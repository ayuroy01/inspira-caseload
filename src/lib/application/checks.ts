import type {
  ActivityKind,
  ApplicationStep,
  EssayStatus,
  Stage,
  TaskKind,
} from "@/generated/prisma/enums";
import type { FactField, ResolvedFact } from "@/lib/facts/types";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type { Activity } from "@/lib/requests";
import { countOf, listOf } from "@/lib/words";
import { AMCAS, mayHaveHoursToCome, mayHaveNoHours } from "./amcas";

export type EssayDraft = {
  title: string;
  status: EssayStatus;
  draft: string;
  maxLength: number | null;
  deadlineId: string | null;
};

export type ActivityEntry = Omit<
  Activity,
  "feedback" | "receivedOn" | "nextDue"
>;

/** Unknown means nobody has said, which is not the same as done. */
export type Check = {
  label: string;
  state: "done" | "todo" | "unknown";
  detail: string;
  /** Set when only the counselor can say it's finished. */
  step?: ApplicationStep;
};

export type ApplicationFacts = {
  stage: Stage;
  personalEssay: EssayDraft | null;
  schoolEssays: EssayDraft[];
  activities: (ActivityEntry & { isWaiting: boolean })[];
  /** The activities don't add up to the hours on the profile. */
  hoursDiffer: boolean;
  tasks: {
    kind: TaskKind;
    title: string;
    isDone: boolean;
    deadlineId: string | null;
    essayId: string | null;
  }[];
  stepsDone: ApplicationStep[];
  mcatScore: ResolvedFact;
  mcatDate: ResolvedFact;
  schoolCount: number;
};

/** How far over the limit a text is. Zero when it fits. */
export function charactersOver(text: string, max: number | null): number {
  return max === null ? 0 : Math.max(0, text.length - max);
}

/** "4,334 of 5,300 characters", counted the way AMCAS does. */
export function lengthOf(text: string, max: number | null): string {
  const used = text.length.toLocaleString("en-US");
  if (max !== null) {
    return `${used} of ${max.toLocaleString("en-US")} characters`;
  }
  return `${used} ${text.length === 1 ? "character" : "characters"}`;
}

export function essayStatusLabel(essay: EssayDraft | null): string {
  if (!essay?.draft) return "No draft here yet";
  const over = charactersOver(essay.draft, essay.maxLength);
  const status = ESSAY_STATUS_LABELS[essay.status];
  return over > 0 ? `${status}, ${countOf(over, "character")} over` : status;
}

/** What to fix in one activity before it can go into AMCAS. */
export function activityProblems(activity: ActivityEntry): string[] {
  const { kind, hours, description, isMostMeaningful, meaning } = activity;
  const problems: string[] = [];
  if (!description) problems.push("No description yet.");
  if (hours === null && !mayHaveNoHours(kind)) problems.push("No hours yet.");
  const missing = [
    !activity.dates && "dates",
    !activity.organization && "an organization",
    !activity.contact && "a contact",
  ].filter((part) => part !== false);
  if (missing.length > 0) problems.push(`AMCAS also needs ${listOf(missing)}.`);
  if (activity.hoursToCome && !mayHaveHoursToCome(kind)) {
    problems.push("AMCAS doesn't take hours still to come for this type.");
  }
  const over = charactersOver(description, AMCAS.activityDescription);
  if (over > 0) {
    problems.push(`Description is ${countOf(over, "character")} too long.`);
  }
  if (isMostMeaningful) {
    if (hours === 0 && activity.hoursToCome) {
      problems.push("One that hasn't started can't be most meaningful.");
    }
    if (!meaning) problems.push("Doesn't say why it mattered most.");
    const extra = charactersOver(meaning, AMCAS.mostMeaningfulReason);
    if (extra > 0) {
      problems.push(
        `Why it mattered is ${countOf(extra, "character")} too long.`,
      );
    }
  }
  return problems;
}

/** Hours this close to the student's record count as the same. */
const HOURS_TOLERANCE = 0.1;

/**
 * Which types count towards the hours on a student's profile. Volunteering
 * with patients can be on either line, so it's allowed on both.
 */
const HOURS_ON_FILE: {
  name: string;
  field: FactField;
  kinds: ActivityKind[];
  either?: ActivityKind;
}[] = [
  {
    name: "Clinical",
    field: "CLINICAL_HOURS",
    kinds: ["PAID_CLINICAL", "SHADOWING"],
    either: "VOLUNTEER_CLINICAL",
  },
  { name: "Research", field: "RESEARCH_HOURS", kinds: ["RESEARCH"] },
  {
    name: "Volunteering",
    field: "VOLUNTEER_HOURS",
    kinds: ["VOLUNTEER_OTHER", "HEALTH_ADVOCACY"],
    either: "VOLUNTEER_CLINICAL",
  },
];

/** Where the activities don't add up to the hours on the student's record. */
export function hoursToCheck(
  activities: ActivityEntry[],
  facts: Record<FactField, ResolvedFact>,
): string[] {
  if (activities.length === 0) return [];
  return HOURS_ON_FILE.flatMap(({ name, field, kinds, either }) => {
    const fact = facts[field];
    if (fact.state !== "known" || typeof fact.reading.value !== "number") {
      return [];
    }
    const onFile = fact.reading.value;
    const certain = activities.filter(({ kind }) => kinds.includes(kind));
    const possible = activities.filter(({ kind }) => kind === either);
    if (certain.length + possible.length === 0) {
      return onFile > 0
        ? [`${name}: ${hoursOf(onFile)} on file, none listed here.`]
        : [];
    }
    // An entry without hours already says so.
    if ([...certain, ...possible].some(({ hours }) => hours === null)) {
      return [];
    }
    const least = totalHours(certain);
    const most = least + totalHours(possible);
    const slack = onFile * HOURS_TOLERANCE;
    if (onFile >= least - slack && onFile <= most + slack) return [];
    const here = onFile > most ? most : least;
    return [`${name}: ${hoursOf(here)} here, ${hoursOf(onFile)} on file.`];
  });
}

const totalHours = (activities: ActivityEntry[]) =>
  activities.reduce((sum, { hours }) => sum + (hours ?? 0), 0);

/** The sides of a student's experience. One type can show two of them. */
const SIDES: { name: string; kinds: ActivityKind[] }[] = [
  {
    name: "Clinical",
    kinds: ["PAID_CLINICAL", "VOLUNTEER_CLINICAL", "SHADOWING"],
  },
  {
    name: "Volunteering",
    kinds: ["VOLUNTEER_CLINICAL", "VOLUNTEER_OTHER", "HEALTH_ADVOCACY"],
  },
  { name: "Research", kinds: ["RESEARCH", "PRESENTATION", "PUBLICATION"] },
  {
    name: "Leading and teaching",
    kinds: ["LEADERSHIP", "TEACHING", "HEALTH_ADVOCACY"],
  },
];

/** How a student's activities spread out, so an empty side stands out. */
export function spreadOf(activities: ActivityEntry[]) {
  return SIDES.map(({ name, kinds }) => {
    const listed = activities.filter(({ kind }) => kinds.includes(kind));
    if (listed.length === 0) return { name, isEmpty: true, detail: "None yet" };
    const hours = totalHours(listed);
    const detail = hours > 0 ? hoursOf(hours) : "Listed, no hours yet";
    return { name, isEmpty: false, detail };
  });
}

/** "1 hour", "1,150 hours". */
export function hoursOf(hours: number): string {
  return `${hours.toLocaleString("en-US")} ${hours === 1 ? "hour" : "hours"}`;
}

/** Whether the main application has gone in. Set by the student's stage. */
export function isSubmitted(stage: Stage): boolean {
  return (
    stage === "APPLIED" ||
    stage === "INTERVIEWING" ||
    stage === "AWAITING_DECISIONS"
  );
}

/**
 * What's left to do. Before submitting, that's what AMCAS needs to accept an
 * application, then what may arrive later. Afterwards it's the school essays.
 */
export function applicationChecks(facts: ApplicationFacts): {
  needed: Check[];
  canFollow: Check[];
} {
  if (isSubmitted(facts.stage)) {
    return { needed: schoolEssayChecks(facts), canFollow: [] };
  }
  return {
    needed: [
      courseworkCheck(facts),
      activitiesCheck(facts),
      schoolListCheck(facts),
      essayCheck("Personal essay", facts.personalEssay),
    ],
    canFollow: [
      stepCheck("Letters", "LETTERS", facts),
      stepCheck("Official transcripts", "TRANSCRIPT", facts),
      mcatCheck(facts),
    ],
  };
}

function schoolEssayChecks({ schoolEssays, tasks }: ApplicationFacts): Check[] {
  // Some work is only known as a task. Once its deadline has essays here,
  // those say more than the task does.
  const covered = new Set(schoolEssays.map((essay) => essay.deadlineId));
  const onlyTasks = tasks.filter(
    ({ kind, isDone, deadlineId, essayId }) =>
      kind === "SECONDARY_ESSAY" &&
      !isDone &&
      // It asks for the next draft of an essay that's already here.
      essayId === null &&
      (deadlineId === null || !covered.has(deadlineId)),
  );
  return [
    ...schoolEssays.map((essay) => essayCheck(essay.title, essay)),
    ...onlyTasks.map(({ title }): Check => ({
      label: title,
      state: "todo",
      detail: "No draft here yet",
    })),
  ];
}

function essayCheck(label: string, essay: EssayDraft | null): Check {
  return {
    label,
    state: essay?.status === "FINAL" ? "done" : "todo",
    detail: essayStatusLabel(essay),
  };
}

/** Typed into AMCAS itself, so all we can do here is not forget it. */
function courseworkCheck({ stepsDone }: ApplicationFacts): Check {
  const about = {
    label: "Colleges and coursework",
    step: "COURSEWORK",
  } as const;
  return stepsDone.includes(about.step)
    ? { ...about, state: "done", detail: "You marked this ready" }
    : {
        ...about,
        state: "unknown",
        detail:
          "Every college and course, entered in AMCAS. Mistakes here are the main reason it sends an application back.",
      };
}

/** We can find gaps, but only the counselor can say the writing is good. */
function activitiesCheck({
  activities,
  hoursDiffer,
  stepsDone,
}: ApplicationFacts): Check {
  const label = "Activities";
  const toDo = (detail: string): Check => ({ label, state: "todo", detail });

  const total = activities.length;
  if (total === 0) return toDo("None here yet");
  const toRead = activities.filter(({ isWaiting }) => isWaiting).length;
  if (toRead > 0) return toDo(`${toRead} of ${total} for you to read`);
  const unfinished = activities.filter(
    (activity) => activityProblems(activity).length > 0,
  ).length;
  if (unfinished > 0) return toDo(`${unfinished} of ${total} to fix`);
  // AMCAS asks for at least one as soon as there are two.
  if (total > 1 && !activities.some((entry) => entry.isMostMeaningful)) {
    return toDo("None marked as most meaningful");
  }

  const step = "ACTIVITIES";
  if (stepsDone.includes(step)) {
    return { label, step, state: "done", detail: "You marked this ready" };
  }
  if (hoursDiffer) {
    return { ...toDo("Hours don't match the profile"), step };
  }
  const detail = `${countOf(total, "activity", "activities")}, no gaps found`;
  return { label, step, state: "unknown", detail };
}

/** Tasks give a hint, but only the counselor can say it's finished. */
function stepCheck(
  label: string,
  step: "LETTERS" | "TRANSCRIPT",
  { tasks, stepsDone }: ApplicationFacts,
): Check {
  if (stepsDone.includes(step)) {
    return { label, step, state: "done", detail: "You marked this ready" };
  }
  const about = tasks.filter((task) => task.kind === step);
  const titlesOf = (isDone: boolean) =>
    listOf(about.filter((t) => t.isDone === isDone).map((t) => t.title));
  if (titlesOf(false)) {
    const detail = `Not finished: ${titlesOf(false)}`;
    return { label, step, state: "todo", detail };
  }
  const detail = titlesOf(true)
    ? `Done so far: ${titlesOf(true)}`
    : "Nobody has said";
  return { label, step, state: "unknown", detail };
}

function schoolListCheck({
  tasks,
  stepsDone,
  schoolCount,
}: ApplicationFacts): Check {
  const label = "School list";
  const step = "SCHOOL_LIST";
  if (schoolCount === 0) {
    return { label, state: "todo", detail: "No schools yet" };
  }
  const detail = `${countOf(schoolCount, "school")} so far`;
  if (stepsDone.includes(step)) {
    return {
      label,
      step,
      state: "done",
      detail: countOf(schoolCount, "school"),
    };
  }
  const isOwed = tasks.some((task) => task.kind === step && !task.isDone);
  return { label, step, state: isOwed ? "todo" : "unknown", detail };
}

function mcatCheck({ mcatScore, mcatDate }: ApplicationFacts): Check {
  const label = "MCAT score";
  const toDo = (detail: string): Check => ({ label, state: "todo", detail });
  switch (mcatScore.state) {
    case "known":
      return { label, state: "done", detail: "On file" };
    case "conflict":
      return toDo("Two sources disagree");
    case "unreadable":
      return toDo("Not clear enough to use");
    case "missing":
      // Page 61 of the guide. Schools only wait for a score they know about.
      return toDo(
        mcatDate.state === "known"
          ? "Not on file. List the test date in AMCAS, so schools know to wait."
          : "Not on file, and no test date",
      );
  }
}
