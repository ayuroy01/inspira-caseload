import { describe, expect, it } from "vitest";
import {
  deadlineAtRisk,
  draftsWaiting,
  goneQuiet,
  interviewWithoutPractice,
  lateTasks,
  mcatPlan,
  missingBasics,
  recordsDisagree,
} from "@/lib/priority/rules";
import type {
  Rule,
  SnapshotEssay,
  StudentSnapshot,
} from "@/lib/priority/types";
import {
  deadline,
  essay,
  inDays,
  session,
  student,
  task,
  TODAY,
  waitingEssay,
} from "../helpers/student";

const level = (rule: Rule, snapshot: StudentSnapshot) =>
  rule(snapshot, TODAY)[0]?.level ?? "none";
/** The headline and the detail, as they read on the card. */
const reason = (rule: Rule, snapshot: StudentSnapshot) => {
  const flag = rule(snapshot, TODAY)[0];
  return [flag?.reason, flag?.detail].filter(Boolean).join(" ");
};

describe("deadline at risk", () => {
  const withWork = (due: number, changes = {}) => {
    const secondary = deadline(due, changes);
    return student({
      deadlines: [secondary],
      tasks: [task(0, { deadlineId: secondary.id })],
    });
  };

  it.each([
    [-1, "now"],
    [0, "now"],
    [7, "now"],
    [8, "soon"],
    [21, "soon"],
    [22, "none"],
  ])("with unfinished work, due in %i days: %s", (due, expected) => {
    expect(level(deadlineAtRisk, withWork(due))).toBe(expected);
  });

  it.each([
    [-1, "soon"],
    [7, "soon"],
    [8, "none"],
  ])("with nothing unfinished, due in %i days: %s", (due, expected) => {
    const snapshot = student({ deadlines: [deadline(due)] });
    expect(level(deadlineAtRisk, snapshot)).toBe(expected);
  });

  it("counts an unfinished essay as work, and leads to it", () => {
    const secondary = deadline(6);
    const about = { title: "Duke: why us", deadlineId: secondary.id };
    const withEssay = (status: "DRAFTING" | "FINAL") =>
      student({
        deadlines: [secondary],
        essays: [essay({ ...about, status })],
      });
    const [flag] = deadlineAtRisk(withEssay("DRAFTING"), TODAY);
    expect(flag).toMatchObject({
      level: "now",
      nextStep: { action: "open-application" },
    });
    expect(reason(deadlineAtRisk, withEssay("DRAFTING"))).toContain(
      "Not finished: 1 essay with the student.",
    );
    expect(level(deadlineAtRisk, withEssay("FINAL"))).toBe("soon");
  });

  it("trusts the essays over a task about them, and says whose turn it is", () => {
    const secondary = deadline(6);
    const about = { deadlineId: secondary.id };
    const tasks = [
      task(-3, { ...about, kind: "SECONDARY_ESSAY", title: "Duke essays" }),
      task(4, { ...about, title: "Pay the fee" }),
    ];
    const withEssays = (...essays: SnapshotEssay[]) =>
      student({ deadlines: [secondary], tasks, essays });

    expect(reason(deadlineAtRisk, withEssays())).toContain(
      "Not finished: Duke essays and Pay the fee.",
    );
    const waiting = { ...waitingEssay(1), ...about };
    const snapshot = withEssays(essay(about), essay(about), waiting);
    expect(reason(deadlineAtRisk, snapshot)).toContain(
      "Not finished: Pay the fee, 2 essays with the student and 1 draft for you to read.",
    );
    expect(deadlineAtRisk(snapshot, TODAY)[0]?.nextStep).toEqual({
      label: "Read the draft",
      action: "open-application",
      section: "essays",
    });
    const final = withEssays(essay({ ...about, status: "FINAL" }));
    expect(reason(deadlineAtRisk, final)).toContain(
      "Not finished: Pay the fee.",
    );
  });

  it("ignores finished deadlines", () => {
    expect(level(deadlineAtRisk, withWork(2, { isDone: true }))).toBe("none");
  });

  it("explains itself", () => {
    expect(reason(deadlineAtRisk, withWork(-2))).toBe(
      "Secondary was due 2 days ago. Not finished: Essay.",
    );
    expect(reason(deadlineAtRisk, withWork(1))).toBe(
      "Secondary is due tomorrow. Not finished: Essay.",
    );
  });
});

describe("wording", () => {
  it("says a test is in 5 days, not due in 5 days", () => {
    const test = deadline(5, { kind: "MCAT", title: "MCAT test day" });
    expect(reason(deadlineAtRisk, student({ deadlines: [test] }))).toBe(
      "MCAT test day is in 5 days.",
    );
  });

  it("asks whether an application was sent, and how a test went", () => {
    const past = (kind: "MCAT" | "SECONDARY_APPLICATION", title: string) =>
      student({ deadlines: [deadline(-2, { kind, title })] });
    const duke = past("SECONDARY_APPLICATION", "Duke");
    expect(reason(deadlineAtRisk, duke)).toBe(
      "Duke was due 2 days ago. Not marked as done.",
    );
    expect(deadlineAtRisk(duke, TODAY)[0]?.nextStep.label).toBe(
      "Check it's sent",
    );
    const test = past("MCAT", "MCAT test day");
    expect(reason(deadlineAtRisk, test)).toContain("was 2 days ago.");
    expect(deadlineAtRisk(test, TODAY)[0]?.nextStep.label).toBe(
      "Check how it went",
    );
  });

  it("writes field names as they read in a sentence", () => {
    const snapshot = student({
      facts: [
        ["CLINICAL_HOURS", "600", "SPREADSHEET", -60],
        ["CLINICAL_HOURS", "about 350", "EMAIL", -10],
      ],
    });
    expect(reason(recordsDisagree, snapshot)).toBe(
      "2 versions of clinical hours. about 350 (email) or 600 (spreadsheet).",
    );
  });
});

describe("interview without practice", () => {
  const interview = (due: number) =>
    deadline(due, { kind: "INTERVIEW", title: "Interview at Example" });
  const prep = (day: number, status: "SCHEDULED" | "COMPLETED" | "CANCELLED") =>
    session(day, { kind: "INTERVIEW_PREP", status });

  it.each([
    [0, "now"],
    [14, "now"],
    [15, "soon"],
    [21, "soon"],
    [22, "none"],
  ])("in %i days: %s", (due, expected) => {
    const snapshot = student({ deadlines: [interview(due)] });
    expect(level(interviewWithoutPractice, snapshot)).toBe(expected);
  });

  it.each([
    ["booked before it", prep(3, "SCHEDULED"), "none"],
    ["booked after it", prep(12, "SCHEDULED"), "now"],
    ["done recently", prep(-21, "COMPLETED"), "none"],
    ["done long ago", prep(-22, "COMPLETED"), "now"],
    ["cancelled", prep(-2, "CANCELLED"), "now"],
    ["never logged", prep(-2, "SCHEDULED"), "now"],
  ])("practice %s", (_, practice, expected) => {
    const snapshot = student({
      deadlines: [interview(10)],
      sessions: [practice],
    });
    expect(level(interviewWithoutPractice, snapshot)).toBe(expected);
  });

  it("asks how a past interview went", () => {
    const snapshot = student({ deadlines: [interview(-1)] });
    expect(reason(interviewWithoutPractice, snapshot)).toBe(
      "Interview at Example was yesterday. No word yet on how it went.",
    );
  });
});

describe("late tasks", () => {
  it.each([
    [0, "none"],
    [-1, "soon"],
    [-7, "soon"],
    [-8, "now"],
  ])("due in %i days: %s", (due, expected) => {
    expect(level(lateTasks, student({ tasks: [task(due)] }))).toBe(expected);
  });

  it("ignores finished tasks and tasks with no date", () => {
    const snapshot = student({
      tasks: [task(-20, { isDone: true }), task(null)],
    });
    expect(level(lateTasks, snapshot)).toBe("none");
  });

  it("gives one reason however many are late, worst first", () => {
    const snapshot = student({
      tasks: [task(-1), task(-9, { title: "Letters" }), task(-3)],
    });
    expect(lateTasks(snapshot, TODAY)).toHaveLength(1);
    expect(reason(lateTasks, snapshot)).toBe(
      "Letters: 9 days late. 2 other tasks also late.",
    );
  });

  it("doesn't repeat work a deadline already names", () => {
    const soon = deadline(5);
    const far = deadline(60);
    const late = (deadlineId: string) =>
      student({ deadlines: [soon, far], tasks: [task(-3, { deadlineId })] });
    expect(level(lateTasks, late(soon.id))).toBe("none");
    expect(level(lateTasks, late(far.id))).toBe("soon");
  });
});

describe("work behind a deadline that isn't close yet", () => {
  const inTwoWeeks = deadline(14);
  const about = { deadlineId: inTwoWeeks.id };

  it("still shows a task or a draft that is urgent by itself", () => {
    const late = (due: number) =>
      student({ deadlines: [inTwoWeeks], tasks: [task(due, about)] });
    expect(level(lateTasks, late(-8))).toBe("now");
    expect(level(lateTasks, late(-7))).toBe("none");
    const waiting = (days: number) =>
      student({
        deadlines: [inTwoWeeks],
        essays: [{ ...waitingEssay(days), ...about }],
      });
    expect(level(draftsWaiting, waiting(14))).toBe("now");
    expect(level(draftsWaiting, waiting(13))).toBe("none");
  });
});

describe("gone quiet", () => {
  it.each([
    [-20, "none"],
    [-21, "soon"],
    [-41, "soon"],
    [-42, "now"],
  ])("last session %i days: %s", (day, expected) => {
    expect(level(goneQuiet, student({ sessions: [session(day)] }))).toBe(
      expected,
    );
  });

  it("is fine when something is booked", () => {
    const snapshot = student({
      sessions: [session(-60), session(0, { status: "SCHEDULED" })],
    });
    expect(level(goneQuiet, snapshot)).toBe("none");
  });

  it("only counts sessions that happened", () => {
    const snapshot = student({
      sessions: [
        session(-50),
        session(-10, { status: "NO_SHOW" }),
        session(-5, { status: "CANCELLED" }),
      ],
    });
    expect(reason(goneQuiet, snapshot)).toBe(
      "Last session was 50 days ago. Missed the one after. Nothing booked.",
    );
  });

  it("notices students who never had a session", () => {
    expect(level(goneQuiet, student({ sessions: [] }))).toBe("soon");
  });
});

describe("MCAT plan", () => {
  // Applying in the 2028 cycle: submissions open May 28, 2027, 157 days away.
  const noScore = (text?: string, changes = {}) =>
    student({
      stage: "MCAT_PREP",
      facts: text ? [["MCAT_DATE", text]] : [],
      ...changes,
    });

  it("asks for a date when there is no score and no plan", () => {
    expect(level(mcatPlan, noScore())).toBe("soon");
    expect(reason(mcatPlan, noScore("sometime in spring"))).toBe(
      'No MCAT score or test date yet. Applications can go in from around May 28, 2027. They said "sometime in spring".',
    );
  });

  it("depends on the student's own cycle, not the calendar", () => {
    expect(level(mcatPlan, noScore(undefined, { cycleYear: 2029 }))).toBe(
      "none",
    );
    const closer = mcatPlan(noScore(), "2027-02-27");
    expect(closer[0]?.level).toBe("now");
  });

  it.each([
    ["a sensible date", "2027-03-20", "none"],
    ["a date after applications open", "2027-06-20", "soon"],
    ["a test 35 days ago", inDays(-35), "none"],
    ["a test 36 days ago with no score", inDays(-36), "soon"],
  ])("with %s", (_, date, expected) => {
    expect(level(mcatPlan, noScore(date))).toBe(expected);
  });

  it("doesn't apply once there's a score or the application is in", () => {
    expect(level(mcatPlan, student())).toBe("none");
    expect(level(mcatPlan, noScore(undefined, { stage: "APPLIED" }))).toBe(
      "none",
    );
  });
});

describe("records", () => {
  it("shows both sides when sources disagree", () => {
    const snapshot = student({
      facts: [
        ["GPA", "3.8", "INTAKE_FORM", -60],
        ["GPA", "3.52", "OFFICIAL_RECORD", -10],
      ],
    });
    expect(reason(recordsDisagree, snapshot)).toBe(
      "2 versions of GPA. 3.52 (official record) or 3.8 (intake form).",
    );
  });

  it("lets one gap pass but not two", () => {
    const oneGap = student({ targetDegrees: [] });
    const twoGaps = student({ targetDegrees: [], cycleYear: null });
    expect(level(missingBasics, oneGap)).toBe("none");
    expect(reason(missingBasics, twoGaps)).toBe(
      "Not enough on file to judge. Missing target degree and application year.",
    );
  });
});

describe("drafts waiting for the counselor", () => {
  it.each([
    [6, "none"],
    [7, "soon"],
    [13, "soon"],
    [14, "now"],
  ])("after %i days: %s", (days, expected) => {
    const snapshot = student({ essays: [waitingEssay(days)] });
    expect(level(draftsWaiting, snapshot)).toBe(expected);
  });

  it("names the one that has waited longest and counts the others", () => {
    const snapshot = student({
      essays: [
        waitingEssay(8, "Duke: why us"),
        waitingEssay(10),
        waitingEssay(1, "Emory: why us"),
      ],
    });
    expect(reason(draftsWaiting, snapshot)).toBe(
      "Personal essay: waiting 10 days for you to read it. 1 other draft waiting too.",
    );
  });

  it("doesn't repeat a draft its deadline already names", () => {
    const soon = deadline(5);
    const far = deadline(60);
    const waiting = (deadlineId: string) =>
      student({
        deadlines: [soon, far],
        essays: [{ ...waitingEssay(9), deadlineId }],
      });
    expect(level(draftsWaiting, waiting(soon.id))).toBe("none");
    expect(level(draftsWaiting, waiting(far.id))).toBe("soon");
  });

  it("counts activities that came in too", () => {
    const choir = { id: "choir", title: "Choir", receivedOn: inDays(-15) };
    const snapshot = student({
      activities: [choir],
      essays: [waitingEssay(9)],
    });
    expect(level(draftsWaiting, snapshot)).toBe("now");
    expect(reason(draftsWaiting, snapshot)).toBe(
      "Choir: waiting 15 days for you to read it. 1 other draft waiting too.",
    );
    // Its own part of the page, which is far down on a phone.
    expect(draftsWaiting(snapshot, TODAY)[0]?.nextStep).toMatchObject({
      section: "activities",
    });
  });

  it("isn't about drafts the student still has", () => {
    const essays = [essay(), essay({ status: "FINAL" })];
    expect(level(draftsWaiting, student({ essays }))).toBe("none");
  });
});
