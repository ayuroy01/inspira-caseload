import type { EssayStatus, Stage, TaskKind } from "@/generated/prisma/enums";
import type { ResolvedFact } from "@/lib/facts/types";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import { countOf, listOf } from "@/lib/words";
import { AMCAS } from "./amcas";

export type EssayDraft = {
  title: string;
  status: EssayStatus;
  draft: string;
  maxLength: number | null;
};

export type ActivityEntry = {
  title: string;
  hours: number | null;
  description: string;
  isMostMeaningful: boolean;
  meaning: string;
};

/** Unknown means nobody has said, which is not the same as done. */
export type Check = {
  label: string;
  state: "done" | "todo" | "unknown";
  detail: string;
  /** The task that would answer this, when nobody has added one. */
  missingTask?: { kind: TaskKind; title: string };
};

export type ApplicationFacts = {
  stage: Stage;
  personalEssay: EssayDraft | null;
  schoolEssays: EssayDraft[];
  activities: ActivityEntry[];
  tasks: { kind: TaskKind; title: string; isDone: boolean }[];
  mcatScore: ResolvedFact;
  schoolCount: number;
};

/** How far over the limit a text is. Zero when it fits. */
export function charactersOver(text: string, max: number | null): number {
  return max === null ? 0 : Math.max(0, text.length - max);
}

export function essayStatusLabel(essay: EssayDraft | null): string {
  if (!essay?.draft) return "Not started";
  const over = charactersOver(essay.draft, essay.maxLength);
  const status = ESSAY_STATUS_LABELS[essay.status];
  return over > 0 ? `${status}, ${countOf(over, "character")} over` : status;
}

/** What to fix in one activity before it can go into AMCAS. */
export function activityProblems(activity: ActivityEntry): string[] {
  const { hours, description, isMostMeaningful, meaning } = activity;
  const problems: string[] = [];
  if (hours === null) problems.push("No hours yet.");
  if (!description) problems.push("No description yet.");
  const over = charactersOver(description, AMCAS.activityDescription);
  if (over > 0) {
    problems.push(`Description is ${countOf(over, "character")} too long.`);
  }
  if (isMostMeaningful) {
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

/** Whether the main application has gone in. Set by the student's stage. */
export function isSubmitted(stage: Stage): boolean {
  return (
    stage === "APPLIED" ||
    stage === "INTERVIEWING" ||
    stage === "AWAITING_DECISIONS"
  );
}

/** What stands between a student and the submit button, in AMCAS order. */
export function applicationChecks(facts: ApplicationFacts): Check[] {
  if (isSubmitted(facts.stage)) return schoolEssayChecks(facts);
  return [
    essayCheck("Personal essay", facts.personalEssay),
    activitiesCheck(facts.activities),
    taskCheck("Letters", "LETTERS", "Letters of recommendation", facts),
    taskCheck("Transcript", "TRANSCRIPT", "Send transcript", facts),
    mcatCheck(facts.mcatScore),
    schoolListCheck(facts),
  ];
}

function schoolEssayChecks({ schoolEssays, tasks }: ApplicationFacts): Check[] {
  if (schoolEssays.length > 0) {
    return schoolEssays.map((essay) => essayCheck(essay.title, essay));
  }
  // The work may only be known as a task so far.
  return tasks
    .filter((task) => task.kind === "SECONDARY_ESSAY" && !task.isDone)
    .map(({ title }) => ({
      label: title,
      state: "todo",
      detail: "No draft here yet",
    }));
}

function essayCheck(label: string, essay: EssayDraft | null): Check {
  const isDone = essay?.status === "FINAL";
  return {
    label,
    state: isDone ? "done" : "todo",
    detail: essayStatusLabel(essay),
  };
}

function activitiesCheck(activities: ActivityEntry[]): Check {
  const answer = (state: Check["state"], detail: string): Check => ({
    label: "Activities",
    state,
    detail,
  });
  const total = activities.length;
  if (total === 0) return answer("todo", "None here yet");
  const unfinished = activities.filter(
    (activity) => activityProblems(activity).length > 0,
  ).length;
  if (unfinished > 0) return answer("todo", `${unfinished} of ${total} to fix`);
  // AMCAS asks for at least one as soon as there are two.
  if (total > 1 && !activities.some((entry) => entry.isMostMeaningful)) {
    return answer("todo", "None marked as most meaningful");
  }
  return answer("done", `${countOf(total, "activity", "activities")}, no gaps`);
}

/** Letters and transcripts are tracked as tasks, so the answer is there. */
function taskCheck(
  label: string,
  kind: TaskKind,
  title: string,
  { tasks }: ApplicationFacts,
): Check {
  const about = tasks.filter((task) => task.kind === kind);
  const open = about.filter((task) => !task.isDone).map((task) => task.title);
  if (open.length > 0) {
    return { label, state: "todo", detail: `Not finished: ${listOf(open)}` };
  }
  return about.length > 0
    ? { label, state: "done", detail: "Task done" }
    : {
        label,
        state: "unknown",
        detail: "Nobody has said",
        missingTask: { kind, title },
      };
}

function mcatCheck(score: ResolvedFact): Check {
  const label = "MCAT score";
  if (score.state === "known")
    return { label, state: "done", detail: "On file" };
  const detail =
    score.state === "conflict" ? "Sources disagree" : "Not on file";
  return { label, state: "todo", detail };
}

function schoolListCheck({ tasks, schoolCount }: ApplicationFacts): Check {
  const label = "School list";
  const isOpen = tasks.some(
    (task) => task.kind === "SCHOOL_LIST" && !task.isDone,
  );
  if (schoolCount === 0) return { label, state: "todo", detail: "No schools" };
  const detail = `${countOf(schoolCount, "school")} so far`;
  return { label, state: isOpen ? "todo" : "done", detail };
}
