import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { COUNSELOR_TIME_ZONE } from "@/lib/config";
import { mondayOf, toIsoDate, type IsoDate } from "@/lib/dates";
import { SESSION_LABELS, STAGE_LABELS } from "@/lib/labels";
import { inReviewOrder, prioritize } from "@/lib/priority/prioritize";
import type { ApplicationSection, Flag, Group } from "@/lib/priority/types";
import type { Stage } from "@/generated/prisma/enums";
import { relativeDay, shortDate } from "@/lib/words";
import { lastSessionDay } from "@/lib/priority/rules";
import { snapshotInclude, toSnapshot, type StudentRow } from "./snapshot";

/** One student as the lists show them. Ready to display, no codes. */
export type CaseloadEntry = {
  id: string;
  name: string;
  firstName: string;
  /** Set when they go by another first name than the one on record. */
  officialName: string | null;
  stage: Stage;
  stageLabel: string;
  cycleYear: number | null;
  group: Group;
  flags: Flag[];
  movedUpBySeveral: boolean;
  /** Why they're in this group, in one line. */
  mainReason: string | null;
  /** Set only while the snooze is in force. */
  snoozedUntil: IsoDate | null;
  /** This week's note and snooze, if there are any. */
  review: { note: string | null; snoozedUntil: IsoDate | null } | null;
  /** False again when something urgent ended the snooze early. */
  isReviewed: boolean;
  lastSession: string;
  lastSessionDay: IsoDate | null;
  nextSession: string | null;
  /** The nearest one still open, even if its day has passed. */
  nextDeadline: { title: string; when: string } | null;
  openTasks: OpenTask[];
  /** Essays and activities that came in, and where the first one is. */
  draftsToRead: number;
  readFirst: ApplicationSection;
  /** What was written down the last time they met. */
  lastNote: string | null;
  /** The note from the latest review, and which week that was. */
  lastReviewNote: { text: string; weekLabel: string } | null;
};

export type OpenTask = {
  id: string;
  title: string;
  dueOn: IsoDate | null;
  dueLabel: string;
  isLate: boolean;
};

/** The whole caseload in review order. */
export async function getCaseload(
  db: PrismaClient,
  today: IsoDate,
  now = new Date(),
): Promise<CaseloadEntry[]> {
  const rows = await db.student.findMany({ include: snapshotInclude });
  const ranked = inReviewOrder(
    rows.map((row) => {
      const student = toSnapshot(row, today);
      return { row, student, priority: prioritize(student, today) };
    }),
  );
  return ranked.map(({ row, student, priority }) => {
    const lastDay = lastSessionDay(student);
    const essaysToRead = student.essays.filter(
      ({ status }) => status === "TO_REVIEW",
    ).length;
    const review = row.reviews[0];
    const isThisWeek =
      review !== undefined && toIsoDate(review.weekOf) === mondayOf(today);
    const snoozedUntil = review?.snoozedUntil && toIsoDate(review.snoozedUntil);
    const snoozeEndedEarly =
      Boolean(snoozedUntil && snoozedUntil > today) && !priority.isSnoozed;
    return {
      id: row.id,
      name: student.name,
      firstName: row.preferredName ?? row.firstName,
      officialName: row.preferredName
        ? `${row.firstName} ${row.lastName}`
        : null,
      stage: row.stage,
      stageLabel: STAGE_LABELS[row.stage],
      cycleYear: row.cycleYear,
      group: priority.group,
      flags: priority.flags,
      movedUpBySeveral: priority.movedUpBySeveral,
      mainReason: priority.movedUpBySeveral
        ? "Several smaller things at once"
        : (priority.flags[0]?.reason ?? null),
      snoozedUntil: priority.isSnoozed ? (student.snooze?.until ?? null) : null,
      review: isThisWeek
        ? { note: review.note, snoozedUntil: snoozedUntil ?? null }
        : null,
      isReviewed: isThisWeek && !snoozeEndedEarly,
      lastSession: lastDay
        ? `Last session ${relativeDay(lastDay, today)}`
        : "No sessions yet",
      lastSessionDay: lastDay,
      nextSession: nextSessionLabel(row, now),
      nextDeadline: nextDeadline(row, today),
      openTasks: openTasks(row, today),
      draftsToRead: essaysToRead + row.activities.length,
      readFirst: essaysToRead > 0 ? "essays" : "activities",
      // Sessions come newest first.
      lastNote:
        row.sessions.find(({ status }) => status === "COMPLETED")?.notes ??
        null,
      lastReviewNote: review?.note ? reviewNote(review, today) : null,
    };
  });
}

export const reviewNote = (
  { note, weekOf }: { note: string | null; weekOf: Date },
  today: IsoDate,
) => ({
  text: note ?? "",
  weekLabel: `Week of ${shortDate(toIsoDate(weekOf), today)}`,
});

function nextDeadline(
  row: StudentRow,
  today: IsoDate,
): CaseloadEntry["nextDeadline"] {
  // Deadlines come soonest first.
  const next = row.deadlines.find(({ completedAt }) => completedAt === null);
  if (!next) return null;
  const when = relativeDay(toIsoDate(next.dueOn), today);
  return {
    title: next.title,
    when: next.isEstimated ? `${when}, estimated` : when,
  };
}

function nextSessionLabel(row: StudentRow, now: Date): string | null {
  const next = row.sessions
    .filter(({ status, startsAt }) => status === "SCHEDULED" && startsAt > now)
    .at(-1); // Sessions come newest first.
  return next
    ? `${SESSION_LABELS[next.kind]}, ${sessionTime(next.startsAt)}`
    : null;
}

/** "Tue, Jan 5, 1:30 PM" on the counselor's clock. */
export function sessionTime(startsAt: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: COUNSELOR_TIME_ZONE,
  }).format(startsAt);
}

export function openTasks(row: StudentRow, today: IsoDate): OpenTask[] {
  return row.tasks
    .filter((task) => task.completedAt === null)
    .map((task) => {
      const dueOn = task.dueOn && toIsoDate(task.dueOn);
      return {
        id: task.id,
        title: task.title,
        dueOn,
        dueLabel: dueOn
          ? `Due ${shortDate(dueOn, today)}, ${relativeDay(dueOn, today)}`
          : (task.dueNote ?? "No date agreed"),
        isLate: dueOn !== null && dueOn < today,
      };
    });
}
