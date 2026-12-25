import type {
  ApplicantType,
  DeadlineKind,
  EssayStatus,
  SessionKind,
  SessionStatus,
  Stage,
  TargetDegree,
  TaskKind,
} from "@/generated/prisma/enums";
import type { IsoDate } from "@/lib/dates";
import type { FactField, ResolvedFact } from "@/lib/facts/types";

/** Everything the rules look at for one student. Plain data, no database. */
export type StudentSnapshot = {
  id: string;
  name: string;
  stage: Stage;
  cycleYear: number | null;
  applicantType: ApplicantType | null;
  targetDegrees: TargetDegree[];
  facts: Record<FactField, ResolvedFact>;
  tasks: SnapshotTask[];
  deadlines: SnapshotDeadline[];
  sessions: SnapshotSession[];
  essays: SnapshotEssay[];
  /** Only the ones waiting for the counselor to read them. */
  activities: { id: string; title: string; receivedOn: IsoDate }[];
  snooze: { until: IsoDate; seenFlags: string[] } | null;
};

export type SnapshotTask = {
  id: string;
  kind: TaskKind;
  title: string;
  dueOn: IsoDate | null;
  isDone: boolean;
  deadlineId: string | null;
  /** Set when it asks for the next draft of one essay. */
  essayId: string | null;
};

export type SnapshotDeadline = {
  id: string;
  kind: DeadlineKind;
  title: string;
  dueOn: IsoDate;
  isDone: boolean;
};

export type SnapshotSession = {
  id: string;
  kind: SessionKind;
  status: SessionStatus;
  day: IsoDate;
};

export type SnapshotEssay = {
  id: string;
  title: string;
  status: EssayStatus;
  /** When a draft that still has to be read arrived. */
  receivedOn: IsoDate | null;
  deadlineId: string | null;
};

/** `now`: needs you this week. `soon`: keep an eye on it. */
export type FlagLevel = "now" | "soon";

/** The parts of the application page where something can be waiting. */
export type ApplicationSection = "essays" | "activities";

export type NextStep =
  | { label: string; action: "book-session"; sessionKind: SessionKind }
  | { label: string; action: "update-tasks" }
  | { label: string; action: "open-application"; section: ApplicationSection }
  | {
      label: string;
      action: "open-student";
      /** The part of the student page that settles it. */
      section: "deadlines" | "numbers";
    };

/** One reason a student needs attention, in words the counselor can act on. */
export type Flag = {
  /**
   * One for each thing it's about that is urgent by itself. Snooze remembers
   * them, so only a new one ends it early. Finishing one never does.
   */
  keys: string[];
  level: FlagLevel;
  /** The short version, enough on its own. */
  reason: string;
  /** What's behind it, if there's more to say. */
  detail?: string;
  nextStep: NextStep;
  /** The outside date this is about, if there is one. Sets the order. */
  deadline: IsoDate | null;
};

export type Rule = (student: StudentSnapshot, today: IsoDate) => Flag[];

export type Group = "now" | "soon" | "on-track";

export type Priority = {
  group: Group;
  /** Most pressing first. */
  flags: Flag[];
  /** Set when several smaller things together moved the student up. */
  movedUpBySeveral: boolean;
  isSnoozed: boolean;
};
