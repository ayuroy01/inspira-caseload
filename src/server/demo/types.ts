import type {
  ActivityKind,
  ApplicantType,
  ApplicationStep,
  DeadlineKind,
  EssayStatus,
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
  /** What the counselor has marked as finished. */
  stepsDone?: ApplicationStep[];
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

export type DemoApplication = {
  /** The one every school sees. */
  personalEssay?: DemoEssay;
  schoolEssays?: DemoSchoolEssay[];
  activities?: DemoActivity[];
};

export type DemoEssay = {
  status?: EssayStatus;
  draft?: string;
  feedback?: string;
  /** The day a draft arrived that the counselor still has to read. */
  receivedDay?: number;
  /** Oldest first. */
  earlierDrafts?: { draft: string; feedback: string }[];
  /** The day the student should send the next draft. */
  nextDueDay?: number;
};

export type DemoSchoolEssay = DemoEssay & {
  title: string;
  maxLength: number | null;
  /** Which of the student's deadlines it's for, by its title. */
  deadline?: string;
};

export type DemoActivity = {
  kind: ActivityKind;
  title: string;
  /** Months from today it began and ended. No end means it's still going. */
  months?: [from: number, to?: number];
  organization?: string;
  contact?: string;
  hours?: number;
  hoursToCome?: number;
  description?: string;
  /** Filled in means it's one of the most meaningful. */
  meaning?: string;
  feedback?: string;
  /** The day it arrived, while the counselor still has to read it. */
  receivedDay?: number;
};
