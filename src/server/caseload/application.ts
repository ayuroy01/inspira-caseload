import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import {
  activityProblems,
  applicationChecks,
  essayStatusLabel,
  hoursToCheck,
  isSubmitted,
  lengthOf,
} from "@/lib/application/checks";
import { toIsoDate, type IsoDate } from "@/lib/dates";
import type { FactField, ResolvedFact } from "@/lib/facts/types";
import { relativeDay, shortDate } from "@/lib/words";

export const applicationInclude = {
  tasks: true,
  deadlines: { orderBy: [{ dueOn: "asc" }, { id: "asc" }] },
  targetSchools: true,
  essays: {
    orderBy: [{ kind: "asc" }, { title: "asc" }, { id: "asc" }],
    include: {
      earlierDrafts: {
        select: { number: true, draft: true, feedback: true },
        orderBy: { number: "asc" },
      },
    },
  },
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
  const essays = inReadingOrder(row).map((essay) => {
    const receivedOn = essay.receivedOn && toIsoDate(essay.receivedOn);
    const deadline = deadlineOf(row, essay);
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
      earlierDrafts: essay.earlierDrafts,
      statusLabel: essayStatusLabel(essay),
      lengthLabel: essay.draft && lengthOf(essay.draft, essay.maxLength),
      arrivedLabel: receivedOn && `Arrived ${relativeDay(receivedOn, today)}`,
      // Nothing is due any more once it's final or handed in.
      dueLabel:
        deadline && essay.status !== "FINAL"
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
  const hoursDiffer = hoursToCheck(activities, facts);
  const { needed, canFollow } = applicationChecks({
    stage: row.stage,
    personalEssay: essays.find((essay) => essay.kind === "PERSONAL") ?? null,
    schoolEssays: essays.filter((essay) => essay.kind === "SCHOOL"),
    activities,
    hoursDiffer: hoursDiffer.length > 0,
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
    hoursDiffer,
    /** What an essay can be written for. */
    deadlines: row.deadlines
      .filter(({ kind }) => !["INTERVIEW", "MCAT", "LETTERS"].includes(kind))
      .map(({ id, title, dueOn }) => ({
        id,
        label: `${title}, ${shortDate(toIsoDate(dueOn), today)}`,
      })),
  };
}

/** The open deadline an essay is written for, if there is one. */
function deadlineOf(row: Row, essay: Row["essays"][number]) {
  return row.deadlines.find(
    ({ id, completedAt }) => id === essay.deadlineId && completedAt === null,
  );
}

/** Drafts to read first, then what's due soonest, and finished ones last. */
function inReadingOrder(row: Row): Row["essays"] {
  const turn = { TO_REVIEW: 0, DRAFTING: 1, FINAL: 2 };
  const dueAt = (essay: Row["essays"][number]) =>
    deadlineOf(row, essay)?.dueOn.getTime() ?? Infinity;
  // Two without a deadline would give Infinity minus Infinity.
  const byDay = (a: number, b: number) => (a === b ? 0 : a - b);
  return [...row.essays].sort(
    (a, b) => turn[a.status] - turn[b.status] || byDay(dueAt(a), dueAt(b)),
  );
}
