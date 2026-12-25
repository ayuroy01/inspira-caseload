import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { ApplicationStep, TaskKind } from "@/generated/prisma/enums";
import { AMCAS } from "@/lib/application/amcas";
import { charactersOver } from "@/lib/application/checks";
import {
  draftArrived,
  draftNumber,
  versionArrived,
} from "@/lib/application/turns";
import { fromIsoDate, type IsoDate } from "@/lib/dates";
import type {
  Essay,
  Remove,
  SaveActivity,
  SaveEssay,
  UpdateStep,
} from "@/lib/requests";
import { notFound } from "@/server/api";
import { invalid, oneAtATime, type Tx } from "./one-at-a-time";
import {
  askForNext,
  finishTasks,
  reopenTasks,
  stopAsking,
  type About,
  type FinishedTask,
} from "./task-changes";

/**
 * Work that comes in ticks off the tasks that asked for it, and the answer
 * says which ones. To undo a change, the page sends the old version back with
 * those tasks in `reopen`.
 */

const MAX_ESSAYS = 40;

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
  { step, isDone, reopen }: UpdateStep,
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
    return finishing(tx, studentId, reopen, null, () =>
      isDone && kind ? finishTasks(tx, { studentId, kind }) : [],
    );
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
    const answer = await finishing(
      tx,
      studentId,
      essay.reopen,
      { essayId: id },
      () =>
        draftArrived(null, essay)
          ? finishEssayTasks(tx, studentId, id, essay)
          : [],
    );
    await askForNextDraft(tx, studentId, id, essay, today);
    return { id, ...answer };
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
  const studentId = await ownerOf(db.essay.findUnique({ where }), "essay");

  return oneAtATime(db, studentId, async (tx) => {
    const before = await tx.essay.findUnique({
      where,
      include: { earlierDrafts: { orderBy: { number: "asc" } } },
    });
    if (!before) throw notFound("essay");
    await requireOwnDeadline(tx, studentId, essay.deadlineId);
    await tx.essay.update({
      where: { id: essayId },
      data: {
        ...data,
        earlierDrafts: { deleteMany: {}, create: earlierDrafts },
      },
    });
    const answer = await finishing(
      tx,
      studentId,
      essay.reopen,
      { essayId },
      () =>
        draftArrived(before, essay)
          ? finishEssayTasks(tx, studentId, essayId, essay)
          : essay.deadlineId !== before.deadlineId
            ? finishSchoolTask(tx, studentId, essay)
            : [],
    );
    await askForNextDraft(tx, studentId, essayId, essay, today);
    return answer;
  });
}

export async function removeEssay(
  db: PrismaClient,
  essayId: string,
  { reopen }: Remove,
) {
  const where = { id: essayId };
  const studentId = await ownerOf(db.essay.findUnique({ where }), "essay");
  await oneAtATime(db, studentId, async (tx) => {
    await stopAsking(tx, { essayId });
    await reopenTasks(tx, studentId, reopen);
    const { count } = await tx.essay.deleteMany({ where });
    if (count === 0) throw notFound("essay");
  });
}

export async function addActivity(
  db: PrismaClient,
  studentId: string,
  activity: SaveActivity,
  today: IsoDate,
) {
  const data = activityData(activity, today);
  return oneAtATime(db, studentId, async (tx) => {
    const count = await tx.activity.count({ where: { studentId } });
    if (count >= AMCAS.activities) {
      throw invalid(`AMCAS takes up to ${AMCAS.activities} activities.`);
    }
    if (activity.isMostMeaningful) {
      await requireRoomForMeaningful(tx, studentId);
    }
    const { id } = await tx.activity.create({
      data: { studentId, ...data },
      select: { id: true },
    });
    await askForNextVersion(tx, studentId, id, activity, today);
    return { id, finished: [] };
  });
}

export async function saveActivity(
  db: PrismaClient,
  activityId: string,
  activity: SaveActivity,
  today: IsoDate,
) {
  const data = activityData(activity, today);
  const where = { id: activityId };
  const studentId = await ownerOf(
    db.activity.findUnique({ where }),
    "activity",
  );
  return oneAtATime(db, studentId, async (tx) => {
    const before = await tx.activity.findUnique({ where });
    if (!before) throw notFound("activity");
    if (activity.isMostMeaningful) {
      await requireRoomForMeaningful(tx, studentId, activityId);
    }
    await tx.activity.update({ where, data });
    const answer = await finishing(
      tx,
      studentId,
      activity.reopen,
      { activityId },
      () =>
        versionArrived(before, activity)
          ? finishTasks(tx, { studentId, activityId })
          : [],
    );
    await askForNextVersion(tx, studentId, activityId, activity, today);
    return answer;
  });
}

export async function removeActivity(db: PrismaClient, activityId: string) {
  const where = { id: activityId };
  const studentId = await ownerOf(
    db.activity.findUnique({ where }),
    "activity",
  );
  await oneAtATime(db, studentId, async (tx) => {
    await stopAsking(tx, { activityId });
    const { count } = await tx.activity.deleteMany({ where });
    if (count === 0) throw notFound("activity");
  });
}

async function ownerOf(
  record: Promise<{ studentId: string } | null>,
  what: string,
): Promise<string> {
  const found = await record;
  if (!found) throw notFound(what);
  return found.studentId;
}

/** Ticks tasks off, or puts them back when this change undoes another. */
async function finishing(
  tx: Tx,
  studentId: string,
  reopen: string[] | null,
  about: About | null,
  finish: () => Promise<FinishedTask[]> | FinishedTask[],
): Promise<{ finished: FinishedTask[] }> {
  if (reopen === null) return { finished: await finish() };
  // What the undone change asked for goes, before the old request comes back.
  if (about) await stopAsking(tx, about);
  await reopenTasks(tx, studentId, reopen);
  return { finished: [] };
}

/** Ticks off what a draft answers, once it comes in or is final. */
async function finishEssayTasks(
  tx: Tx,
  studentId: string,
  essayId: string,
  essay: SaveEssay,
): Promise<FinishedTask[]> {
  const asked = await finishTasks(tx, { studentId, essayId });

  if (essay.kind === "PERSONAL") {
    const about = { studentId, kind: "PERSONAL_STATEMENT" } as const;
    if (essay.status === "FINAL") {
      return [...asked, ...(await finishTasks(tx, about))];
    }
    // A second draft may be asked for already. One draft answers one task.
    return asked.length > 0 ? asked : finishTasks(tx, about, 1);
  }
  return [...asked, ...(await finishSchoolTask(tx, studentId, essay))];
}

/** One task covers all of a school's essays, so they all have to be in. */
async function finishSchoolTask(
  tx: Tx,
  studentId: string,
  { kind, deadlineId }: SaveEssay,
): Promise<FinishedTask[]> {
  if (kind !== "SCHOOL" || deadlineId === null) return [];
  const missing = await tx.essay.count({
    where: { studentId, deadlineId, draft: "" },
  });
  if (missing > 0) return [];
  return finishTasks(tx, {
    studentId,
    deadlineId,
    kind: "SECONDARY_ESSAY",
    essayId: null,
  });
}

async function askForNextDraft(
  tx: Tx,
  studentId: string,
  essayId: string,
  essay: SaveEssay,
  today: IsoDate,
) {
  const isWithStudent = essay.status === "DRAFTING" && essay.draft !== "";
  const { title } = aboutEssay(essay);
  await askForNext(
    tx,
    { essayId },
    {
      studentId,
      kind:
        essay.kind === "PERSONAL" ? "PERSONAL_STATEMENT" : "SECONDARY_ESSAY",
      title: `${title}, draft ${draftNumber(essay) + 1}`,
      deadlineId: essay.deadlineId,
    },
    isWithStudent ? essay.nextDue : null,
    essay.reopen ? null : today,
  );
}

async function askForNextVersion(
  tx: Tx,
  studentId: string,
  activityId: string,
  { title, receivedOn, nextDue, reopen }: SaveActivity,
  today: IsoDate,
) {
  await askForNext(
    tx,
    { activityId },
    {
      studentId,
      kind: "ACTIVITIES_LIST",
      title: `${title}, next version`,
      deadlineId: null,
    },
    receivedOn ? null : nextDue,
    reopen ? null : today,
  );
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

/** AMCAS decides these for the personal essay, not whoever is typing. */
const aboutEssay = ({ kind, title, maxLength }: Essay) =>
  kind === "PERSONAL"
    ? { title: "Personal essay", maxLength: AMCAS.personalEssay }
    : { title, maxLength };

/** Checks an essay, and turns it into what the database stores. */
function essayData(essay: SaveEssay, today: IsoDate) {
  const { status, draft, feedback, receivedOn, deadlineId, earlierDrafts } =
    essay;
  const about = aboutEssay(essay);
  if (status !== "DRAFTING" && !draft) throw invalid("Add the draft first.");
  if (status === "FINAL" && charactersOver(draft, about.maxLength) > 0) {
    throw invalid("It's over the limit. Shorten it before marking it final.");
  }
  // Only a draft that still has to be read is waiting since a day.
  const isWaiting = status === "TO_REVIEW";
  if (isWaiting && !receivedOn) throw invalid("Say when the draft arrived.");
  return {
    ...about,
    status,
    draft,
    feedback,
    deadlineId,
    earlierDrafts,
    receivedOn: isWaiting ? arrivalDay(receivedOn, today) : null,
  };
}

/** Checks an activity, and turns it into what the database stores. */
function activityData(activity: SaveActivity, today: IsoDate) {
  if (activity.receivedOn && !activity.description) {
    throw invalid("Add the description first.");
  }
  return {
    kind: activity.kind,
    title: activity.title,
    dates: activity.dates,
    organization: activity.organization,
    contact: activity.contact,
    hours: activity.hours,
    hoursToCome: activity.hoursToCome,
    description: activity.description,
    isMostMeaningful: activity.isMostMeaningful,
    meaning: activity.meaning,
    feedback: activity.feedback,
    receivedOn: arrivalDay(activity.receivedOn, today),
  };
}

function arrivalDay(receivedOn: IsoDate | null, today: IsoDate): Date | null {
  if (receivedOn === null) return null;
  if (receivedOn > today) {
    throw invalid("That day hasn't come yet. Say when it arrived.");
  }
  return fromIsoDate(receivedOn);
}
