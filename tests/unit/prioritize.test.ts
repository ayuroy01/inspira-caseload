import { describe, expect, it } from "vitest";
import {
  inReviewOrder,
  prioritize,
  urgentKeys,
} from "@/lib/priority/prioritize";
import type { StudentSnapshot } from "@/lib/priority/types";
import {
  deadline,
  inDays,
  session,
  student,
  task,
  TODAY,
  waitingEssay,
} from "../helpers/student";

const conflictingGpa: [
  ["GPA", string, "INTAKE_FORM", number],
  ["GPA", string, "EMAIL", number],
  ["MCAT_SCORE", string],
  ["CLINICAL_HOURS", string],
] = [
  ["GPA", "3.8", "INTAKE_FORM", -60],
  ["GPA", "3.5", "EMAIL", -10],
  ["MCAT_SCORE", "512"],
  ["CLINICAL_HOURS", "400"],
];

describe("groups", () => {
  it("is on track with no flags", () => {
    expect(prioritize(student(), TODAY)).toMatchObject({
      group: "on-track",
      flags: [],
    });
  });

  it("follows the most serious flag, and shows it first", () => {
    const result = prioritize(
      student({ facts: conflictingGpa, tasks: [task(-20)] }),
      TODAY,
    );
    expect(result.group).toBe("now");
    expect(result.flags.map((flag) => flag.level)).toEqual(["now", "soon"]);
  });

  it("moves up when three smaller things add up", () => {
    const two = student({ facts: conflictingGpa, tasks: [task(-2)] });
    const three = { ...two, sessions: [session(-25)] };
    expect(prioritize(two, TODAY)).toMatchObject({
      group: "soon",
      movedUpBySeveral: false,
    });
    expect(prioritize(three, TODAY)).toMatchObject({
      group: "now",
      movedUpBySeveral: true,
    });
  });

  it("never calls a nearly empty record on track", () => {
    const blank = student({
      facts: [],
      cycleYear: null,
      targetDegrees: [],
      applicantType: null,
    });
    expect(prioritize(blank, TODAY).group).not.toBe("on-track");
  });
});

describe("snooze", () => {
  const late = student({ tasks: [task(-20)] });
  const snoozed = (snapshot: StudentSnapshot, until = 7): StudentSnapshot => {
    const { flags, group } = prioritize(snapshot, TODAY);
    return {
      ...snapshot,
      snooze: { until: inDays(until), seenFlags: urgentKeys(flags, group) },
    };
  };
  const isSnoozed = (snapshot: StudentSnapshot, today = TODAY) =>
    prioritize(snapshot, today).isSnoozed;

  it("lasts until the chosen day", () => {
    expect(isSnoozed(snoozed(late), inDays(6))).toBe(true);
    expect(isSnoozed(snoozed(late), inDays(7))).toBe(false);
  });

  it("ends early when something new becomes urgent", () => {
    const interview = deadline(5, { kind: "INTERVIEW" });
    expect(isSnoozed({ ...snoozed(late), deadlines: [interview] })).toBe(false);
  });

  it("stays when some of the urgent work gets finished", () => {
    const tasks = [task(-20), task(-15)];
    const drafts = [waitingEssay(20), waitingEssay(15)];
    const both = snoozed(student({ tasks, essays: drafts }));
    expect(
      isSnoozed({
        ...both,
        tasks: [{ ...tasks[0]!, isDone: true }, tasks[1]!],
        essays: [{ ...drafts[0]!, status: "DRAFTING" }, drafts[1]!],
      }),
    ).toBe(true);
  });

  it("ends when one more task or draft becomes urgent, but not before", () => {
    const small = task(-7);
    const withSmall = snoozed(student({ tasks: [task(-20), small] }));
    expect(isSnoozed(withSmall)).toBe(true);
    // A day later it's more than a week late as well.
    expect(isSnoozed(withSmall, inDays(1))).toBe(false);
  });

  it("stays when a small thing is added", () => {
    const withSmall = {
      ...snoozed(late),
      facts: student({ facts: conflictingGpa }).facts,
    };
    expect(isSnoozed(withSmall)).toBe(true);
  });

  it("ends when small things add up for the first time", () => {
    const calm = snoozed(student({ facts: conflictingGpa, tasks: [task(-2)] }));
    expect(isSnoozed(calm)).toBe(true);
    expect(isSnoozed({ ...calm, sessions: [session(-25)] })).toBe(false);
  });
});

describe("review order", () => {
  const order = (...students: StudentSnapshot[]) =>
    inReviewOrder(
      students.map((entry) => ({
        student: entry,
        priority: prioritize(entry, TODAY),
      })),
    ).map((entry) => entry.student.name);

  it("goes by group, then nearest deadline, then how much is going on", () => {
    const withDeadline = (name: string, due: number) => {
      const secondary = deadline(due);
      return student({
        name,
        deadlines: [secondary],
        tasks: [task(0, { deadlineId: secondary.id })],
      });
    };
    expect(
      order(
        student({ name: "Fine" }),
        withDeadline("Later", 15),
        student({ name: "Late work", tasks: [task(-20)] }),
        withDeadline("Six days", 6),
        withDeadline("Overdue", -2),
        student({
          name: "Late work and more",
          tasks: [task(-20)],
          facts: conflictingGpa,
        }),
      ),
    ).toEqual([
      "Overdue",
      "Six days",
      "Late work and more",
      "Late work",
      "Later",
      "Fine",
    ]);
  });

  it("puts the quietest student first when all else is equal", () => {
    const late = { tasks: [task(-20)] };
    const booked = session(5, { status: "SCHEDULED" });
    expect(
      order(
        student({ ...late, name: "Recent", sessions: [session(-3), booked] }),
        student({ ...late, name: "Quiet", sessions: [session(-40), booked] }),
      ),
    ).toEqual(["Quiet", "Recent"]);
  });
});
