import { addDays, daysBetween, type IsoDate } from "@/lib/dates";
import type { FactField } from "@/lib/facts/types";
import { fieldInSentence, inTheirWords } from "@/lib/facts/words";
import { countOf, listOf, relativeDay, shortDate } from "@/lib/words";
import { THRESHOLDS as T } from "./thresholds";
import type {
  Flag,
  FlagLevel,
  NextStep,
  Rule,
  SnapshotDeadline,
  StudentSnapshot,
} from "./types";

/**
 * The rules, most serious first. To add one, write a function that returns
 * flags and put it in this list.
 */
export const RULES: Rule[] = [
  deadlineAtRisk,
  interviewWithoutPractice,
  draftsWaiting,
  lateTasks,
  goneQuiet,
  mcatPlan,
  recordsDisagree,
  missingBasics,
];

/** A school or testing deadline is close, or gone, and work isn't finished. */
export function deadlineAtRisk(
  student: StudentSnapshot,
  today: IsoDate,
): Flag[] {
  return student.deadlines.flatMap((deadline): Flag[] => {
    if (deadline.isDone || deadline.kind === "INTERVIEW") return [];
    const daysLeft = daysBetween(today, deadline.dueOn);
    if (daysLeft > T.deadlineSoonDays) return [];

    const { work, nextStep } = unfinishedFor(student, deadline);
    const flag = (level: FlagLevel, reason: string, detail?: string): Flag => ({
      keys: [`deadline:${deadline.id}`],
      level,
      reason,
      detail,
      nextStep,
      deadline: deadline.dueOn,
    });
    // A test happens on its day; everything else is due by it.
    const due = deadline.kind === "MCAT" ? "" : "due ";
    const when = `${due}${relativeDay(deadline.dueOn, today)}`;
    const reason = `${deadline.title} ${daysLeft < 0 ? "was" : "is"} ${when}.`;

    if (work.length > 0) {
      return [
        flag(
          daysLeft <= T.deadlineNowDays ? "now" : "soon",
          reason,
          `Not finished: ${listOf(work)}.`,
        ),
      ];
    }
    // Nothing is known to be unfinished, so a reminder is enough.
    if (daysLeft > T.deadlineNowDays) return [];
    return [
      flag("soon", reason, daysLeft < 0 ? "Not marked as done." : undefined),
    ];
  });
}

/** An interview is coming and no practice interview is booked or recent. */
export function interviewWithoutPractice(
  student: StudentSnapshot,
  today: IsoDate,
): Flag[] {
  return student.deadlines.flatMap((interview): Flag[] => {
    if (interview.isDone || interview.kind !== "INTERVIEW") return [];
    const daysLeft = daysBetween(today, interview.dueOn);

    if (daysLeft < 0) {
      return [
        {
          keys: [`interview-done:${interview.id}`],
          level: "soon",
          reason: `${interview.title} was ${relativeDay(interview.dueOn, today)}.`,
          detail: "No word yet on how it went.",
          nextStep: {
            label: "Ask how it went",
            action: "open-student",
            section: "deadlines",
          },
          deadline: null,
        },
      ];
    }
    if (daysLeft > T.interviewSoonDays) return [];

    const oldestThatCounts = addDays(today, -T.practiceCountsForDays);
    const hasPractice = student.sessions.some(
      ({ kind, status, day }) =>
        kind === "INTERVIEW_PREP" &&
        ((status === "SCHEDULED" && day >= today && day <= interview.dueOn) ||
          (status === "COMPLETED" && day >= oldestThatCounts)),
    );
    if (hasPractice) return [];
    return [
      {
        keys: [`interview:${interview.id}`],
        level: daysLeft <= T.interviewNowDays ? "now" : "soon",
        reason: `${interview.title} is ${relativeDay(interview.dueOn, today)}.`,
        detail: "No practice interview booked.",
        nextStep: {
          label: "Book a practice interview",
          action: "book-session",
          sessionKind: "INTERVIEW_PREP",
        },
        deadline: interview.dueOn,
      },
    ];
  });
}

/** Work the student owes is past the date they agreed. */
export function lateTasks(student: StudentSnapshot, today: IsoDate): Flag[] {
  const isSaid = saidByDeadline(student, today);
  const late = student.tasks
    .flatMap(({ id, title, dueOn, isDone, deadlineId }) => {
      if (isDone || dueOn === null || dueOn >= today) return [];
      const daysLate = daysBetween(dueOn, today);
      const isUrgent = daysLate > T.taskNowAfterDaysLate;
      return isSaid(deadlineId, isUrgent)
        ? []
        : [{ id, title, daysLate, isUrgent }];
    })
    .sort((a, b) => b.daysLate - a.daysLate);

  const latest = late[0];
  if (!latest) return [];
  const others = late.length - 1;
  return [
    {
      keys: late.filter((t) => t.isUrgent).map(({ id }) => `late:${id}`),
      level: latest.isUrgent ? "now" : "soon",
      reason: `${latest.title}: ${countOf(latest.daysLate, "day")} late.`,
      detail:
        others > 0 ? `${countOf(others, "other task")} also late.` : undefined,
      nextStep: { label: "Agree a new date", action: "update-tasks" },
      deadline: null,
    },
  ];
}

/** The student did their part, and is now waiting for the counselor. */
export function draftsWaiting(
  student: StudentSnapshot,
  today: IsoDate,
): Flag[] {
  const isSaid = saidByDeadline(student, today);
  const drafts = [
    ...student.essays
      .filter(({ status }) => status === "TO_REVIEW")
      .map((entry) => ({ ...entry, isActivity: false })),
    ...student.activities.map((entry) => ({
      ...entry,
      deadlineId: null,
      isActivity: true,
    })),
  ];
  const waiting = drafts
    .flatMap(({ id, title, receivedOn, deadlineId, isActivity }) => {
      if (receivedOn === null) return [];
      const days = daysBetween(receivedOn, today);
      const isUrgent = days >= T.draftWaitingNowDays;
      return days < T.draftWaitingSoonDays || isSaid(deadlineId, isUrgent)
        ? []
        : [{ id, title, days, isUrgent, isActivity }];
    })
    .sort((a, b) => b.days - a.days);

  const oldest = waiting[0];
  if (!oldest) return [];
  const others = waiting.length - 1;
  return [
    {
      keys: waiting.filter((d) => d.isUrgent).map(({ id }) => `draft:${id}`),
      level: oldest.isUrgent ? "now" : "soon",
      reason: `${oldest.title}: waiting ${oldest.days} days for you to read it.`,
      detail:
        others > 0
          ? `${countOf(others, "other draft")} waiting too.`
          : undefined,
      nextStep: oldest.isActivity
        ? {
            label: "Read the activity",
            action: "open-application",
            section: "activities",
          }
        : {
            label: "Read the draft",
            action: "open-application",
            section: "essays",
          },
      deadline: null,
    },
  ];
}

/** No recent session and nothing booked. Silence is easy to miss. */
export function goneQuiet(student: StudentSnapshot, today: IsoDate): Flag[] {
  const hasBooking = student.sessions.some(
    ({ status, day }) => status === "SCHEDULED" && day >= today,
  );
  if (hasBooking) return [];

  const flag = (level: FlagLevel, reason: string, detail: string): Flag[] => [
    {
      keys: ["quiet"],
      level,
      reason,
      detail,
      nextStep: {
        label: "Book a check-in",
        action: "book-session",
        sessionKind: "CHECK_IN",
      },
      deadline: null,
    },
  ];

  const last = lastSessionDay(student);
  if (!last) return flag("soon", "No sessions so far.", "Nothing booked.");
  const days = daysBetween(last, today);
  if (days < T.quietSoonDays) return [];

  const missed = student.sessions.some(
    ({ status, day }) => status === "NO_SHOW" && day > last,
  );
  return flag(
    days >= T.quietNowDays ? "now" : "soon",
    `Last session was ${days} days ago.`,
    missed ? "Missed the one after. Nothing booked." : "Nothing booked.",
  );
}

/** Applying soon with no MCAT score, and no workable plan to get one. */
export function mcatPlan(student: StudentSnapshot, today: IsoDate): Flag[] {
  const stillPreparing =
    student.stage === "BUILDING_EXPERIENCE" ||
    student.stage === "MCAT_PREP" ||
    student.stage === "WRITING";
  const { MCAT_SCORE: score, MCAT_DATE: testDate } = student.facts;
  if (!stillPreparing || !student.cycleYear || "reading" in score) return [];

  const applicationsOpen = submissionsOpen(student.cycleYear);
  const daysLeft = daysBetween(today, applicationsOpen);
  const flag = (
    level: FlagLevel,
    reason: string,
    detail: string,
    label: string,
  ): Flag[] => [
    {
      keys: ["mcat"],
      level,
      reason,
      detail,
      nextStep: { label, action: "open-student", section: "numbers" },
      deadline: null,
    },
  ];

  if (testDate.state === "missing" || testDate.state === "unreadable") {
    if (daysLeft > T.mcatSoonDays) return [];
    const said =
      testDate.state === "unreadable"
        ? ` They said "${testDate.fact.rawText}".`
        : "";
    return flag(
      daysLeft <= T.mcatNowDays ? "now" : "soon",
      "No MCAT score or test date yet.",
      `Applications can go in from around ${shortDate(applicationsOpen, today)}.${said}`,
      "Settle on a test date",
    );
  }

  const testDay = String(testDate.reading.value);
  if (daysBetween(testDay, today) > T.mcatScoreExpectedAfterDays) {
    return flag(
      "soon",
      `MCAT was ${relativeDay(testDay, today)}.`,
      "No score on file yet.",
      "Ask for the score",
    );
  }
  if (testDay > applicationsOpen) {
    return flag(
      "soon",
      `MCAT is planned for ${shortDate(testDay, today)}.`,
      `Applications can go in before that, from around ${shortDate(applicationsOpen, today)}.`,
      "Check the timing",
    );
  }
  return [];
}

/** Two sources say different things, so decisions could rest on a wrong one. */
export function recordsDisagree(student: StudentSnapshot): Flag[] {
  const conflicts = Object.entries(student.facts).flatMap(([field, fact]) =>
    fact.state === "conflict" ? [{ field: field as FactField, fact }] : [],
  );
  const first = conflicts[0];
  if (!first) return [];
  const versions = [first.fact.fact, ...first.fact.disagreeing];
  const others = conflicts.length - 1;
  return [
    {
      keys: conflicts.map(({ field }) => `disagree:${field}`),
      level: "soon",
      reason: `${versions.length} versions of ${fieldInSentence(first.field)}.`,
      detail:
        `${versions.map(inTheirWords).join(" or ")}.` +
        (others > 0 ? ` ${countOf(others, "other detail")} to check too.` : ""),
      nextStep: {
        label: "Pick the right one",
        action: "open-student",
        section: "numbers",
      },
      deadline: null,
    },
  ];
}

/** Too little is known to say the student is fine, so we never claim it. */
export function missingBasics(student: StudentSnapshot): Flag[] {
  const missing: string[] = [];
  if (!("reading" in student.facts.GPA)) missing.push("GPA");
  if (!("reading" in student.facts.CLINICAL_HOURS)) {
    missing.push("clinical hours");
  }
  if (student.targetDegrees.length === 0) missing.push("target degree");
  if (student.cycleYear === null) missing.push("application year");
  if (student.applicantType === null) missing.push("first time or reapplying");

  if (missing.length < T.missingBasicsForUnclear) return [];
  return [
    {
      keys: ["missing"],
      level: "soon",
      reason: "Not enough on file to judge.",
      detail: `Missing ${listOf(missing)}.`,
      nextStep: {
        label: "Fill in the basics",
        action: "open-student",
        section: "numbers",
      },
      deadline: null,
    },
  ];
}

/** The last session that really happened. */
export function lastSessionDay(student: StudentSnapshot): IsoDate | null {
  return student.sessions.reduce<IsoDate | null>(
    (latest, { status, day }) =>
      status === "COMPLETED" && (!latest || day > latest) ? day : latest,
    null,
  );
}

/** AMCAS submissions open in late May, the year before medical school starts. */
function submissionsOpen(cycleYear: number): IsoDate {
  return `${cycleYear - 1}-05-28`;
}

/** What a deadline still needs, and the best thing to do about it. */
function unfinishedFor(
  student: StudentSnapshot,
  deadline: SnapshotDeadline,
): { work: string[]; nextStep: NextStep } {
  const essays = student.essays.filter(
    (essay) => essay.deadlineId === deadline.id,
  );
  const tasks = student.tasks.filter(
    (task) =>
      !task.isDone &&
      task.deadlineId === deadline.id &&
      // The essays themselves say more than a task about them.
      task.essayId === null &&
      (task.kind !== "SECONDARY_ESSAY" || essays.length === 0),
  );
  const toRead = essays.filter(({ status }) => status === "TO_REVIEW").length;
  const toWrite = essays.filter(({ status }) => status === "DRAFTING").length;

  const work = tasks.map(({ title }) => title);
  if (toWrite > 0) work.push(`${countOf(toWrite, "essay")} with the student`);
  if (toRead > 0) work.push(`${countOf(toRead, "draft")} for you to read`);

  if (toRead > 0) {
    return {
      work,
      nextStep: {
        label: "Read the draft",
        action: "open-application",
        section: "essays",
      },
    };
  }
  if (work.length > 0) {
    return {
      work,
      nextStep:
        tasks.length > 0
          ? { label: "See what's missing", action: "update-tasks" }
          : {
              label: "See what's missing",
              action: "open-application",
              section: "essays",
            },
    };
  }
  return {
    work,
    nextStep: {
      label: deadline.kind === "MCAT" ? "Check how it went" : "Check it's sent",
      action: "open-student",
      section: "deadlines",
    },
  };
}

/**
 * Whether a deadline's own reason already covers a piece of work, so it isn't
 * said twice. Urgent work is only covered by a deadline that's urgent too.
 */
function saidByDeadline(student: StudentSnapshot, today: IsoDate) {
  const levels = new Map(
    deadlineAtRisk(student, today).map(({ keys, level }) => [keys[0], level]),
  );
  return (deadlineId: string | null, isUrgent: boolean) => {
    const level = levels.get(`deadline:${deadlineId}`);
    return level === "now" || (level === "soon" && !isUrgent);
  };
}
