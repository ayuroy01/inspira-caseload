import type {
  ApplicantType,
  DeadlineKind,
  FactField,
  FactSource,
  SchoolStatus,
  SessionKind,
  SessionStatus,
  Stage,
  TargetDegree,
  TaskKind,
} from "@/generated/prisma/enums";
import type { IsoDate } from "@/lib/dates";

/** All day numbers count from today: -3 is three days ago, 5 is in five days. */
export type DemoStudent = {
  firstName: string;
  lastName: string;
  preferredName?: string;
  pronouns?: string;
  homeState?: string;
  currentStatus?: string;
  school?: string;
  degree?: string;
  stage: Stage;
  cycleYear?: number;
  applicantType?: ApplicantType;
  targetDegrees?: TargetDegree[];
  specialties?: string[];
  targetRegions?: string[];
  leadership?: string;
  awards?: string;
  employment?: string;
  goals?: string;
  values?: string;
  helpWanted?: string;
  facts?: DemoFact[];
  deadlines?: DemoDeadline[];
  tasks?: DemoTask[];
  sessions?: DemoSession[];
  schools?: Partial<Record<SchoolStatus, string[]>>;
};

export type DemoFact = {
  field: FactField;
  text: string;
  source: FactSource;
  day: number;
  confirmedDay?: number;
};

export type DemoDeadline = {
  kind: DeadlineKind;
  title: string;
  /** A day number, or a fixed calendar date such as the AMCAS opening. */
  due: number | IsoDate;
  isEstimated?: boolean;
  doneDay?: number;
  /** Work that has to be finished for this deadline. */
  tasks?: DemoTask[];
};

export type DemoTask = {
  kind: TaskKind;
  title: string;
  due?: number;
  dueNote?: string;
  doneDay?: number;
};

export type DemoSession = {
  kind: SessionKind;
  day: number;
  status?: SessionStatus;
  notes?: string;
};
