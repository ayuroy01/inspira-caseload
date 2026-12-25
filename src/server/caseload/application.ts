import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { AMCAS } from "@/lib/application/amcas";
import {
  activityProblems,
  applicationChecks,
  charactersOver,
  essayStatusLabel,
  isSubmitted,
} from "@/lib/application/checks";
import type { ResolvedFact } from "@/lib/facts/types";
import type { SaveActivity, SaveEssay } from "@/lib/requests";
import { ApiError, notFound } from "@/server/api";

const MAX_ESSAYS = 40;

const invalid = (message: string) =>
  new ApiError(400, "invalid_input", message);

export const applicationInclude = {
  tasks: true,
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
export function toApplication(row: Row, mcatScore: ResolvedFact) {
  const essays = row.essays.map((essay) => ({
    id: essay.id,
    kind: essay.kind,
    title: essay.title,
    maxLength: essay.maxLength,
    status: essay.status,
    draft: essay.draft,
    feedback: essay.feedback,
    statusLabel: essayStatusLabel(essay),
  }));
  const activities = row.activities.map((activity) => ({
    id: activity.id,
    title: activity.title,
    hours: activity.hours,
    description: activity.description,
    isMostMeaningful: activity.isMostMeaningful,
    meaning: activity.meaning,
    problems: activityProblems(activity),
  }));
  const checks = applicationChecks({
    stage: row.stage,
    personalEssay: essays.find((essay) => essay.kind === "PERSONAL") ?? null,
    schoolEssays: essays.filter((essay) => essay.kind === "SCHOOL"),
    activities,
    tasks: row.tasks.map(({ kind, title, completedAt }) => ({
      kind,
      title,
      isDone: completedAt !== null,
    })),
    mcatScore,
    schoolCount: row.targetSchools.length,
  });
  return {
    isSubmitted: isSubmitted(row.stage),
    checks,
    readyCount: checks.filter((check) => check.state === "done").length,
    toReadCount: essays.filter((essay) => essay.status === "TO_REVIEW").length,
    essays,
    activities,
  };
}

export async function addEssay(
  db: PrismaClient,
  studentId: string,
  essay: SaveEssay,
) {
  const data = essayData(essay);
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { essays: { select: { kind: true } } },
  });
  if (!student) throw notFound("student");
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
) {
  const { count } = await db.essay.updateMany({
    where: { id: essayId, kind: essay.kind },
    data: essayData(essay),
  });
  if (count === 0) throw notFound("essay");
}

export async function removeEssay(db: PrismaClient, essayId: string) {
  const { count } = await db.essay.deleteMany({ where: { id: essayId } });
  if (count === 0) throw notFound("essay");
}

function essayData({ kind, title, maxLength, ...text }: SaveEssay) {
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
  return { ...about, ...text };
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
