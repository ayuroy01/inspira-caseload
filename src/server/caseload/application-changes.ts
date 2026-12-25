import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { ApplicationStep, TaskKind } from "@/generated/prisma/enums";
import { AMCAS } from "@/lib/application/amcas";
import { charactersOver } from "@/lib/application/checks";
import { fromIsoDate, type IsoDate } from "@/lib/dates";
import type { SaveActivity, SaveEssay, UpdateStep } from "@/lib/requests";
import { ApiError, notFound } from "@/server/api";

type Tx = Prisma.TransactionClient;
type FinishedTask = { id: string; title: string };

const MAX_ESSAYS = 40;

const invalid = (message: string) =>
  new ApiError(400, "invalid_input", message);

/** The tasks that ask for each part. Coursework never has one. */
const STEP_TASKS: Record<ApplicationStep, TaskKind | null> = {
  COURSEWORK: null,
  ACTIVITIES: "ACTIVITIES_LIST",
  SCHOOL_LIST: "SCHOOL_LIST",
  LETTERS: "LETTERS",
  TRANSCRIPT: "TRANSCRIPT",
};

/** Marks a part finished that only a person can judge, or takes that back. */
export async function setStepDone(
  db: PrismaClient,
  studentId: string,
  { step, isDone }: UpdateStep,
) {
  return oneAtATime(db, studentId, async (tx) => {
    const { stepsDone } = await tx.student.findUniqueOrThrow({
      where: { id: studentId },
      select: { stepsDone: true },
    });
    const others = stepsDone.filter((done) => done !== step);
    await tx.student.update({
      where: { id: studentId },
      data: { stepsDone: isDone ? [...others, step] : others },
    });
    const kind = STEP_TASKS[step];
    return {
      finished:
        isDone && kind ? await finishTasks(tx, { studentId, kind }) : [],
    };
  });
}

export async function addEssay(
  db: PrismaClient,
  studentId: string,
  essay: SaveEssay,
  today: IsoDate,
) {
  const { earlierDrafts, ...data } = essayData(essay, today);
  return oneAtATime(db, studentId, async (tx) => {
    await requireOwnDeadline(tx, studentId, essay.deadlineId);
    const essays = await tx.essay.findMany({
      where: { studentId },
      select: { kind: true },
    });
    if (essays.length >= MAX_ESSAYS) {
      throw invalid("This student already has plenty of essays.");
    }
    if (
      essay.kind === "PERSONAL" &&
      essays.some(({ kind }) => kind === "PERSONAL")
    ) {
      throw invalid("This student already has a personal essay.");
    }
    const { id } = await tx.essay.create({
      data: {
        studentId,
        kind: essay.kind,
        ...data,
        earlierDrafts: { create: earlierDrafts },
      },
      select: { id: true },
    });
    const before = { status: "DRAFTING", draft: "" } as const;
    return {
      id,
      finished: await finishEssayTasks(tx, studentId, before, essay),
    };
  });
}

/** Saves every part of an essay except its kind, which never changes. */
export async function saveEssay(
  db: PrismaClient,
  essayId: string,
  essay: SaveEssay,
  today: IsoDate,
) {
  const { earlierDrafts, ...data } = essayData(essay, today);
  const where = { id: essayId, kind: essay.kind };
  const found = await db.essay.findUnique({
    where,
    select: { studentId: true },
  });
  if (!found) throw notFound("essay");
  const { studentId } = found;

  return oneAtATime(db, studentId, async (tx) => {
    const before = await tx.essay.findUnique({ where });
    if (!before) throw notFound("essay");
    await requireOwnDeadline(tx, studentId, essay.deadlineId);
    await tx.essay.update({
      where: { id: essayId },
      data: {
        ...data,
        earlierDrafts: { deleteMany: {}, create: earlierDrafts },
      },
    });
    return { finished: await finishEssayTasks(tx, studentId, before, essay) };
  });
}

export async function removeEssay(db: PrismaClient, essayId: string) {
  const { count } = await db.essay.deleteMany({ where: { id: essayId } });
  if (count === 0) throw notFound("essay");
}

export async function addActivity(
  db: PrismaClient,
  studentId: string,
  activity: SaveActivity,
) {
  return oneAtATime(db, studentId, async (tx) => {
    const count = await tx.activity.count({ where: { studentId } });
    if (count >= AMCAS.activities) {
      throw invalid(`AMCAS takes up to ${AMCAS.activities} activities.`);
    }
    if (activity.isMostMeaningful)
      await requireRoomForMeaningful(tx, studentId);
    return tx.activity.create({
      data: { studentId, ...activity },
      select: { id: true },
    });
  });
}

export async function saveActivity(
  db: PrismaClient,
  activityId: string,
  activity: SaveActivity,
) {
  const found = await db.activity.findUnique({
    where: { id: activityId },
    select: { studentId: true },
  });
  if (!found) throw notFound("activity");
  await oneAtATime(db, found.studentId, async (tx) => {
    if (activity.isMostMeaningful) {
      await requireRoomForMeaningful(tx, found.studentId, activityId);
    }
    await tx.activity.update({ where: { id: activityId }, data: activity });
  });
}

export async function removeActivity(db: PrismaClient, activityId: string) {
  const { count } = await db.activity.deleteMany({ where: { id: activityId } });
  if (count === 0) throw notFound("activity");
}

/**
 * Changes to one student's application take turns. Two tabs saving at once
 * can't both take the last free place, or undo each other's work.
 */
async function oneAtATime<T>(
  db: PrismaClient,
  studentId: string,
  change: (tx: Tx) => Promise<T>,
): Promise<T> {
  return db.$transaction(async (tx) => {
    const found = await tx.$queryRaw<unknown[]>`
      SELECT 1 FROM "Student" WHERE "id" = ${studentId} FOR UPDATE`;
    if (found.length === 0) throw notFound("student");
    return change(tx);
  });
}

/** Ticks off the tasks an essay answers, once a draft comes in or is final. */
async function finishEssayTasks(
  tx: Tx,
  studentId: string,
  before: Pick<SaveEssay, "status" | "draft">,
  { kind, status, draft, deadlineId }: SaveEssay,
): Promise<FinishedTask[]> {
  const isNews =
    status !== before.status &&
    (status === "FINAL" || (status === "TO_REVIEW" && draft !== before.draft));
  if (!isNews) return [];

  if (kind === "PERSONAL") {
    // A second draft may be asked for already. One draft answers one task.
    return finishTasks(
      tx,
      { studentId, kind: "PERSONAL_STATEMENT" },
      status === "FINAL" ? undefined : 1,
    );
  }
  if (deadlineId === null) return [];
  // One task covers all of a school's essays, so they all have to be in.
  const missing = await tx.essay.count({
    where: { studentId, deadlineId, status: "DRAFTING" },
  });
  return missing > 0
    ? []
    : finishTasks(tx, { studentId, kind: "SECONDARY_ESSAY", deadlineId });
}

async function finishTasks(
  tx: Tx,
  about: Prisma.TaskWhereInput,
  take?: number,
): Promise<FinishedTask[]> {
  const open = await tx.task.findMany({
    where: { ...about, completedAt: null },
    orderBy: [{ dueOn: "asc" }, { id: "asc" }],
    take,
    select: { id: true, title: true },
  });
  await tx.task.updateMany({
    where: { id: { in: open.map(({ id }) => id) } },
    data: { completedAt: new Date() },
  });
  return open;
}

async function requireOwnDeadline(
  tx: Tx,
  studentId: string,
  deadlineId: string | null,
) {
  if (deadlineId === null) return;
  const own = await tx.deadline.count({ where: { id: deadlineId, studentId } });
  if (own === 0) throw invalid("That deadline isn't one of this student's.");
}

async function requireRoomForMeaningful(
  tx: Tx,
  studentId: string,
  exceptId?: string,
) {
  const others = await tx.activity.count({
    where: { studentId, isMostMeaningful: true, id: { not: exceptId } },
  });
  if (others >= AMCAS.mostMeaningful) {
    throw invalid(
      `AMCAS takes up to ${AMCAS.mostMeaningful} most meaningful activities. Take one off first.`,
    );
  }
}

/** Checks an essay, and turns it into what the database stores. */
function essayData(
  { kind, title, maxLength, receivedOn, ...text }: SaveEssay,
  today: IsoDate,
) {
  // AMCAS decides these for the personal essay, not whoever is typing.
  const about =
    kind === "PERSONAL"
      ? { title: "Personal essay", maxLength: AMCAS.personalEssay }
      : { title, maxLength };
  if (text.status !== "DRAFTING" && !text.draft) {
    throw invalid("Add the draft first.");
  }
  if (
    text.status === "FINAL" &&
    charactersOver(text.draft, about.maxLength) > 0
  ) {
    throw invalid("It's over the limit. Shorten it before marking it final.");
  }
  // Only a draft that still has to be read is waiting since a day.
  const isWaiting = text.status === "TO_REVIEW";
  if (isWaiting && !receivedOn) throw invalid("Say when the draft arrived.");
  if (isWaiting && receivedOn && receivedOn > today) {
    throw invalid("That day hasn't come yet. Say when the draft arrived.");
  }
  return {
    ...about,
    ...text,
    receivedOn: isWaiting && receivedOn ? fromIsoDate(receivedOn) : null,
  };
}
