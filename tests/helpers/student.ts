import { FactField } from "@/generated/prisma/enums";
import { addDays } from "@/lib/dates";
import { resolveFact } from "@/lib/facts/resolve";
import type { FactRecord, FactSource, ResolvedFact } from "@/lib/facts/types";
import type {
  SnapshotDeadline,
  SnapshotEssay,
  SnapshotSession,
  SnapshotTask,
  StudentSnapshot,
} from "@/lib/priority/types";

/** A Tuesday. Day numbers in these helpers count from here. */
export const TODAY = "2026-12-22";
export const inDays = (days: number) => addDays(TODAY, days);

let nextId = 0;
const id = (prefix: string) => `${prefix}-${nextId++}`;

type Written = [
  field: FactField,
  text: string,
  source?: FactSource,
  day?: number,
];

/** A student with nothing to flag, plus whatever the test changes. */
export function student(
  changes: Partial<Omit<StudentSnapshot, "facts">> & { facts?: Written[] } = {},
): StudentSnapshot {
  const facts = changes.facts ?? [
    ["GPA", "3.7"],
    ["MCAT_SCORE", "512"],
    ["CLINICAL_HOURS", "400"],
  ];
  return {
    id: id("student"),
    name: "Test Student",
    stage: "WRITING",
    cycleYear: 2028,
    applicantType: "FIRST_TIME",
    targetDegrees: ["MD"],
    tasks: [],
    deadlines: [],
    sessions: [session(-5), session(10, { status: "SCHEDULED" })],
    essays: [],
    activities: [],
    snooze: null,
    ...changes,
    facts: resolveAll(facts),
  };
}

export function task(
  due: number | null,
  changes: Partial<SnapshotTask> = {},
): SnapshotTask {
  return {
    id: id("task"),
    kind: "OTHER",
    title: "Essay",
    dueOn: due === null ? null : inDays(due),
    isDone: false,
    deadlineId: null,
    essayId: null,
    ...changes,
  };
}

export function deadline(
  due: number,
  changes: Partial<SnapshotDeadline> = {},
): SnapshotDeadline {
  return {
    id: id("deadline"),
    kind: "SECONDARY_APPLICATION",
    title: "Secondary",
    dueOn: inDays(due),
    isDone: false,
    ...changes,
  };
}

export function essay(changes: Partial<SnapshotEssay> = {}): SnapshotEssay {
  return {
    id: id("essay"),
    title: "Personal essay",
    status: "DRAFTING",
    receivedOn: null,
    deadlineId: null,
    ...changes,
  };
}

/** A draft that arrived this many days ago and hasn't been read. */
export const waitingEssay = (days: number, title?: string) =>
  essay({
    status: "TO_REVIEW",
    receivedOn: inDays(-days),
    ...(title && { title }),
  });

export function session(
  day: number,
  changes: Partial<SnapshotSession> = {},
): SnapshotSession {
  return {
    id: id("session"),
    kind: "CHECK_IN",
    status: "COMPLETED",
    day: inDays(day),
    ...changes,
  };
}

function resolveAll(written: Written[]) {
  const records = written.map(
    ([field, rawText, source = "INTAKE_FORM", day = -30]): FactRecord => ({
      id: id("fact"),
      field,
      rawText,
      source,
      recordedOn: inDays(day),
      confirmedOn: null,
    }),
  );
  return Object.fromEntries(
    Object.values(FactField).map((field) => [
      field,
      resolveFact(
        records.filter((record) => record.field === field),
        TODAY,
      ),
    ]),
  ) as Record<FactField, ResolvedFact>;
}
