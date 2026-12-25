import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { AMCAS } from "@/lib/application/amcas";
import {
  activityProblems,
  applicationChecks,
  charactersOver,
  essayStatusLabel,
  hoursToCheck,
  isSubmitted,
} from "@/lib/application/checks";
import { fromIsoDate, toIsoDate, type IsoDate } from "@/lib/dates";
import type { FactField, ResolvedFact } from "@/lib/facts/types";
import type { SaveActivity, SaveEssay, UpdateStep } from "@/lib/requests";
import { relativeDay, shortDate } from "@/lib/words";
import { ApiError, notFound } from "@/server/api";

const MAX_ESSAYS = 40;

const invalid = (message: string) =>
  new ApiError(400, "invalid_input", message);

export const applicationInclude = {
  tasks: true,
  deadlines: { orderBy: [{ dueOn: "asc" }, { id: "asc" }] },
  targetSchools: true,
  essays: { orderBy: [{ kind: "asc" }, { title: "asc" }, { id: "asc" }] },
  activities: {
    orderBy: [{ isMostMeaningful: "desc" }, { title: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.StudentInclude;

type Row = Prisma.StudentGetPayload<{ include: typeof applicationInclude }>;

export type Application = ReturnType<typeof toApplication>;
export type EssayRecord = Application["essays"][number];
export type ActivityRecord = Application["activities"][number];

/** A student's essays and activities, with what's left to do. */
export function toApplication(
  row: Row,
  facts: Record<FactField, ResolvedFact>,
  today: IsoDate,
) {
  const inWords = (date: Date) => {
    const day = toIsoDate(date);
    return `${shortDate(day, today)}, ${relativeDay(day, today)}`;
  };
  const essays = row.essays.map((essay) => {
    const receivedOn = essay.receivedOn && toIsoDate(essay.receivedOn);
    const deadline = row.deadlines.find(({ id }) => id === essay.deadlineId);
    return {
      id: essay.id,
      kind: essay.kind,
      title: essay.title,
      maxLength: essay.maxLength,
      status: essay.status,
      draft: essay.draft,
      feedback: essay.feedback,
      receivedOn,
      deadlineId: essay.deadlineId,
      statusLabel: essayStatusLabel(essay),
      arrivedLabel: receivedOn && `Arrived ${relativeDay(receivedOn, today)}`,
      // Nothing is due any more once it's final or handed in.
      dueLabel:
        deadline && !deadline.completedAt && essay.status !== "FINAL"
          ? `Due ${inWords(deadline.dueOn)}`
          : null,
    };
  });
  const activities = row.activities.map((activity) => ({
    id: activity.id,
    kind: activity.kind,
    title: activity.title,
    hours: activity.hours,
    description: activity.description,
    isMostMeaningful: activity.isMostMeaningful,
    meaning: activity.meaning,
    feedback: activity.feedback,
    problems: activityProblems(activity),
  }));
  const { needed, canFollow } = applicationChecks({
    stage: row.stage,
    personalEssay: essays.find((essay) => essay.kind === "PERSONAL") ?? null,
    schoolEssays: essays.filter((essay) => essay.kind === "SCHOOL"),
    activities,
    tasks: row.tasks.map(({ kind, title, completedAt, deadlineId }) => ({
      kind,
      title,
      isDone: completedAt !== null,
      deadlineId,
    })),
    stepsDone: row.stepsDone,
    mcatScore: facts.MCAT_SCORE,
    schoolCount: row.targetSchools.length,
  });
  return {
    stage: row.stage,
    isSubmitted: isSubmitted(row.stage),
    needed,
    canFollow,
    readyCount: needed.filter((check) => check.state === "done").length,
    toReadCount: essays.filter((essay) => essay.status === "TO_REVIEW").length,
    essays,
    activities,
    hoursToCheck: hoursToCheck(activities, facts),
    /** What an essay can be written for. */
    deadlines: row.deadlines
      .filter(({ kind }) => !["INTERVIEW", "MCAT", "LETTERS"].includes(kind))
      .map(({ id, title, dueOn }) => ({
        id,
        label: `${title}, ${shortDate(toIsoDate(dueOn), today)}`,
      })),
  };
}

/** Marks a part finished that only a person can judge, or takes that back. */
export async function setStepDone(
  db: PrismaClient,
  studentId: string,
  { step, isDone }: UpdateStep,
) {
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { stepsDone: true },
  });
  if (!student) throw notFound("student");
  const others = student.stepsDone.filter((done) => done !== step);
  await db.student.update({
    where: { id: studentId },
    data: { stepsDone: isDone ? [...others, step] : others },
  });
}

export async function addEssay(
  db: PrismaClient,
  studentId: string,
  essay: SaveEssay,
  today: IsoDate,
) {
  const data = essayData(essay, today);
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: {
      essays: { select: { kind: true } },
      deadlines: { select: { id: true } },
    },
  });
  if (!student) throw notFound("student");
  requireOwnDeadline(student.deadlines, essay.deadlineId);
  if (student.essays.length >= MAX_ESSAYS) {
    throw invalid("This student already has plenty of essays.");
  }
  if (
    essay.kind === "PERSONAL" &&
    student.essays.some(({ kind }) => kind === "PERSONAL")
  ) {
    throw invalid("This student already has a personal essay.");
  }
  return db.essay.create({
    data: { studentId, kind: essay.kind, ...data },
    select: { id: true },
  });
}

/** Saves every part of an essay except its kind, which never changes. */
export async function saveEssay(
  db: PrismaClient,
  essayId: string,
  essay: SaveEssay,
  today: IsoDate,
) {
  const data = essayData(essay, today);
  const current = await db.essay.findUnique({
    where: { id: essayId, kind: essay.kind },
    select: { student: { select: { deadlines: { select: { id: true } } } } },
  });
  if (!current) throw notFound("essay");
  requireOwnDeadline(current.student.deadlines, essay.deadlineId);
  await db.essay.update({ where: { id: essayId }, data });
}

function requireOwnDeadline(own: { id: string }[], deadlineId: string | null) {
  if (deadlineId !== null && !own.some(({ id }) => id === deadlineId)) {
    throw invalid("That deadline isn't one of this student's.");
  }
}

export async function removeEssay(db: PrismaClient, essayId: string) {
  const { count } = await db.essay.deleteMany({ where: { id: essayId } });
  if (count === 0) throw notFound("essay");
}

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

export async function addActivity(
  db: PrismaClient,
  studentId: string,
  activity: SaveActivity,
) {
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { activities: { select: { isMostMeaningful: true } } },
  });
  if (!student) throw notFound("student");
  if (student.activities.length >= AMCAS.activities) {
    throw invalid(`AMCAS takes up to ${AMCAS.activities} activities.`);
  }
  if (activity.isMostMeaningful) {
    requireRoomForMeaningful(
      student.activities.filter((entry) => entry.isMostMeaningful).length,
    );
  }
  return db.activity.create({
    data: { studentId, ...activity },
    select: { id: true },
  });
}

export async function saveActivity(
  db: PrismaClient,
  activityId: string,
  activity: SaveActivity,
) {
  const current = await db.activity.findUnique({ where: { id: activityId } });
  if (!current) throw notFound("activity");
  if (activity.isMostMeaningful) {
    requireRoomForMeaningful(
      await db.activity.count({
        where: {
          studentId: current.studentId,
          isMostMeaningful: true,
          id: { not: activityId },
        },
      }),
    );
  }
  await db.activity.update({ where: { id: activityId }, data: activity });
}

export async function removeActivity(db: PrismaClient, activityId: string) {
  const { count } = await db.activity.deleteMany({ where: { id: activityId } });
  if (count === 0) throw notFound("activity");
}

function requireRoomForMeaningful(others: number) {
  if (others >= AMCAS.mostMeaningful) {
    throw invalid(
      `AMCAS takes up to ${AMCAS.mostMeaningful} most meaningful activities. Take one off first.`,
    );
  }
}
