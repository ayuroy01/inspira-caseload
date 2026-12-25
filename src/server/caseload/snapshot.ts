import type { Fact, Prisma } from "@/generated/prisma/client";
import { FactField } from "@/generated/prisma/enums";
import { COUNSELOR_TIME_ZONE } from "@/lib/config";
import { toIsoDate, todayIn, type IsoDate } from "@/lib/dates";
import { resolveFact } from "@/lib/facts/resolve";
import type { FactRecord, ResolvedFact } from "@/lib/facts/types";
import type { StudentSnapshot } from "@/lib/priority/types";

/** The related rows the priority rules need. */
export const snapshotInclude = {
  facts: true,
  tasks: { orderBy: [{ dueOn: "asc" }, { id: "asc" }] },
  deadlines: { orderBy: [{ dueOn: "asc" }, { id: "asc" }] },
  sessions: { orderBy: { startsAt: "desc" } },
  // Not the drafts themselves: the list never shows them.
  essays: {
    select: {
      id: true,
      title: true,
      status: true,
      receivedOn: true,
      deadlineId: true,
    },
    orderBy: { id: "asc" },
  },
  // Only the ones waiting for the counselor matter to the list.
  activities: {
    where: { receivedOn: { not: null } },
    select: { id: true, title: true, receivedOn: true },
    orderBy: { id: "asc" },
  },
  reviews: { orderBy: { weekOf: "desc" }, take: 1 },
} satisfies Prisma.StudentInclude;

export type StudentRow = Prisma.StudentGetPayload<{
  include: typeof snapshotInclude;
}>;

export function toSnapshot(row: StudentRow, today: IsoDate): StudentSnapshot {
  const review = row.reviews[0];
  return {
    id: row.id,
    name: displayName(row),
    stage: row.stage,
    cycleYear: row.cycleYear,
    applicantType: row.applicantType,
    targetDegrees: row.targetDegrees,
    facts: resolveFacts(row.facts, today),
    tasks: row.tasks.map((task) => ({
      id: task.id,
      kind: task.kind,
      title: task.title,
      dueOn: task.dueOn && toIsoDate(task.dueOn),
      isDone: task.completedAt !== null,
      deadlineId: task.deadlineId,
      essayId: task.essayId,
    })),
    deadlines: row.deadlines.map((deadline) => ({
      id: deadline.id,
      kind: deadline.kind,
      title: deadline.title,
      dueOn: toIsoDate(deadline.dueOn),
      isDone: deadline.completedAt !== null,
    })),
    sessions: row.sessions.map((session) => ({
      id: session.id,
      kind: session.kind,
      status: session.status,
      day: todayIn(COUNSELOR_TIME_ZONE, session.startsAt),
    })),
    essays: row.essays.map((essay) => ({
      id: essay.id,
      title: essay.title,
      status: essay.status,
      receivedOn: essay.receivedOn && toIsoDate(essay.receivedOn),
      deadlineId: essay.deadlineId,
    })),
    activities: row.activities.flatMap(({ id, title, receivedOn }) =>
      receivedOn ? [{ id, title, receivedOn: toIsoDate(receivedOn) }] : [],
    ),
    snooze: review?.snoozedUntil
      ? { until: toIsoDate(review.snoozedUntil), seenFlags: review.seenFlags }
      : null,
  };
}

function displayName(row: {
  firstName: string;
  preferredName: string | null;
  lastName: string;
}): string {
  return `${row.preferredName ?? row.firstName} ${row.lastName}`;
}

export function resolveFacts(
  rows: Fact[],
  today: IsoDate,
): Record<FactField, ResolvedFact> {
  const records = rows.map((row): FactRecord => ({
    id: row.id,
    field: row.field,
    rawText: row.rawText,
    source: row.source,
    recordedOn: toIsoDate(row.recordedOn),
    confirmedOn: row.confirmedOn && toIsoDate(row.confirmedOn),
  }));
  const entries = Object.values(FactField).map((field) => [
    field,
    resolveFact(
      records.filter((record) => record.field === field),
      today,
    ),
  ]);
  return Object.fromEntries(entries) as Record<FactField, ResolvedFact>;
}
