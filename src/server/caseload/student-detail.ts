import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { SchoolStatus, type SessionStatus } from "@/generated/prisma/enums";
import { toIsoDate, type IsoDate } from "@/lib/dates";
import { FIELD_NAMES, SOURCE_NAMES } from "@/lib/facts/words";
import type { FactField } from "@/lib/facts/types";
import {
  APPLICANT_LABELS,
  DEGREE_LABELS,
  SCHOOL_STATUS_LABELS,
  SESSION_LABELS,
  STAGE_LABELS,
} from "@/lib/labels";
import { prioritize } from "@/lib/priority/prioritize";
import { relativeDay, shortDate } from "@/lib/words";
import { applicationInclude, toApplication } from "./application";
import { openTasks, reviewNote, sessionTime } from "./caseload";
import { snapshotInclude, toSnapshot } from "./snapshot";

const detailInclude = {
  ...applicationInclude,
  ...snapshotInclude,
  // The priority rules need less of these than this page does.
  essays: applicationInclude.essays,
  activities: applicationInclude.activities,
  targetSchools: { orderBy: { name: "asc" } },
  // The rules only look at the first, which is the latest.
  reviews: { orderBy: { weekOf: "desc" } },
} satisfies Prisma.StudentInclude;

type DetailRow = Prisma.StudentGetPayload<{ include: typeof detailInclude }>;

/** The order the numbers and dates appear in. */
const FACT_ORDER: FactField[] = [
  "GPA",
  "MCAT_SCORE",
  "MCAT_DATE",
  "CLINICAL_HOURS",
  "RESEARCH_HOURS",
  "VOLUNTEER_HOURS",
  "GRADUATION_DATE",
];

const STATUS_WORDS: Partial<Record<SessionStatus, string>> = {
  NO_SHOW: "Missed",
  CANCELLED: "Cancelled",
};

export type StudentDetail = NonNullable<
  Awaited<ReturnType<typeof getStudentDetail>>
>;
export type DeadlineEntry = StudentDetail["deadlines"][number];
export type SessionEntry = StudentDetail["sessions"]["past"][number];
export type FactEntry = StudentDetail["facts"][number];

/** Everything about one student, ready to display. Null when not found. */
export async function getStudentDetail(
  db: PrismaClient,
  id: string,
  today: IsoDate,
  now = new Date(),
) {
  const row = await db.student.findUnique({
    where: { id },
    include: detailInclude,
  });
  if (!row) return null;

  const snapshot = toSnapshot(row, today);
  const { flags, group, movedUpBySeveral } = prioritize(snapshot, today);

  return {
    id: row.id,
    name: snapshot.name,
    firstName: row.preferredName ?? row.firstName,
    pronouns: row.pronouns,
    stageLabel: STAGE_LABELS[row.stage],
    cycleYear: row.cycleYear,
    about: aboutFields(row),
    priority: { flags, group, movedUpBySeveral },
    openTasks: openTasks(row, today),
    doneTasks: row.tasks
      .filter((task) => task.completedAt !== null)
      .map((task) => ({ id: task.id, title: task.title })),
    deadlines: row.deadlines.map((deadline) => {
      const dueOn = toIsoDate(deadline.dueOn);
      return {
        id: deadline.id,
        title: deadline.title,
        dateLabel: shortDate(dueOn, today),
        relativeLabel: relativeDay(dueOn, today),
        isEstimated: deadline.isEstimated,
        isDone: deadline.completedAt !== null,
      };
    }),
    sessions: splitSessions(row, now),
    reviewNotes: row.reviews
      .filter(({ note }) => note)
      .map((review) => ({ id: review.id, ...reviewNote(review, today) })),
    application: toApplication(row, snapshot.facts, today),
    schools: Object.keys(SCHOOL_STATUS_LABELS).flatMap((key) => {
      const status = SchoolStatus[key as SchoolStatus];
      const names = row.targetSchools
        .filter((school) => school.status === status)
        .map((school) => school.name);
      return names.length > 0
        ? [{ status, label: SCHOOL_STATUS_LABELS[status], names }]
        : [];
    }),
    facts: FACT_ORDER.map((field) => ({
      field,
      label: FIELD_NAMES[field],
      resolved: snapshot.facts[field],
      records: factRecords(row, field, today),
    })),
  };
}

/** Profile answers in reading order. A null value means nobody has said. */
function aboutFields(row: DetailRow) {
  const list = (items: string[]) => items.join(", ") || null;
  const fields: [label: string, value: string | null][] = [
    ["Home state", row.homeState],
    ["Current status", row.currentStatus],
    ["School", row.school],
    ["Degree", row.degree],
    ["Applying as", row.applicantType && APPLICANT_LABELS[row.applicantType]],
    [
      "Target degree",
      list(row.targetDegrees.map((degree) => DEGREE_LABELS[degree])),
    ],
    ["Specialties", list(row.specialties)],
    ["Preferred regions", list(row.targetRegions)],
    ["Leadership", row.leadership],
    ["Awards", row.awards],
    ["Work", row.employment],
    ["Goals", row.goals],
    ["What matters to them", row.values],
    ["Where they want help", row.helpWanted],
  ];
  return fields.map(([label, value]) => ({
    label,
    value: value?.trim() || null,
  }));
}

function splitSessions(row: DetailRow, now: Date) {
  const entries = row.sessions.map((session) => ({
    id: session.id,
    label: SESSION_LABELS[session.kind],
    time: sessionTime(session.startsAt),
    status: session.status,
    statusLabel: STATUS_WORDS[session.status] ?? null,
    notes: session.notes,
    hasStarted: session.startsAt <= now,
  }));
  // Rows come newest first. Upcoming reads better soonest first.
  return {
    needsLogging: entries.filter(
      (entry) => entry.hasStarted && entry.status === "SCHEDULED",
    ),
    upcoming: entries.filter((entry) => !entry.hasStarted).reverse(),
    past: entries.filter(
      (entry) => entry.hasStarted && entry.status !== "SCHEDULED",
    ),
  };
}

function factRecords(row: DetailRow, field: FactField, today: IsoDate) {
  return row.facts
    .filter((fact) => fact.field === field)
    .sort(
      (a, b) =>
        b.recordedOn.getTime() - a.recordedOn.getTime() ||
        a.id.localeCompare(b.id),
    )
    .map((fact) => ({
      id: fact.id,
      rawText: fact.rawText,
      sourceName: SOURCE_NAMES[fact.source],
      recordedLabel: `Recorded on ${shortDate(toIsoDate(fact.recordedOn), today)}`,
    }));
}
