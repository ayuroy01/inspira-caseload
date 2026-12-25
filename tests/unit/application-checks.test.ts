import { describe, expect, it } from "vitest";
import {
  activityProblems,
  applicationChecks,
  essayStatusLabel,
  hoursToCheck,
  spreadOf,
  type ActivityEntry,
  type ApplicationFacts,
  type EssayDraft,
} from "@/lib/application/checks";
import { buildDemoCaseload } from "@/server/demo/caseload";
import { DEMO_APPLICATIONS } from "@/server/demo/applications";
import { student } from "../helpers/student";

const activity = (changes: Partial<ActivityEntry> = {}): ActivityEntry => ({
  kind: "PAID_CLINICAL",
  title: "Clinic assistant",
  dates: "Sep 2025 to now",
  organization: "County clinic",
  contact: "A. Lee, 555-0100",
  hours: 120,
  hoursToCome: null,
  description: "Checked patients in.",
  isMostMeaningful: false,
  meaning: "",
  ...changes,
});
const read = (changes: Partial<ActivityEntry> = {}) => ({
  ...activity(changes),
  isWaiting: false,
});
const essay = (changes: Partial<EssayDraft> = {}): EssayDraft => ({
  title: "Why this school",
  status: "FINAL",
  draft: "Because.",
  maxLength: 100,
  deadlineId: null,
  ...changes,
});
const facts = (changes: Partial<ApplicationFacts> = {}): ApplicationFacts => ({
  stage: "WRITING",
  personalEssay: null,
  schoolEssays: [],
  activities: [],
  hoursDiffer: false,
  tasks: [],
  stepsDone: [],
  mcatScore: { state: "missing" },
  mcatDate: { state: "missing" },
  schoolCount: 0,
  ...changes,
});
const allChecks = (changes: Partial<ApplicationFacts> = {}) => {
  const { needed, canFollow } = applicationChecks(facts(changes));
  return [...needed, ...canFollow];
};
const check = (label: string, changes: Partial<ApplicationFacts>) =>
  allChecks(changes).find((item) => item.label === label);
const task = (
  changes: Partial<ApplicationFacts["tasks"][number]>,
): ApplicationFacts["tasks"][number] => ({
  kind: "LETTERS",
  title: "Ask two professors",
  isDone: false,
  deadlineId: null,
  essayId: null,
  ...changes,
});

describe("activities", () => {
  it("finds nothing wrong with a complete one", () => {
    expect(activityProblems(activity())).toEqual([]);
  });

  it("allows exactly 700 characters and names how many are too many", () => {
    expect(
      activityProblems(activity({ description: "a".repeat(700) })),
    ).toEqual([]);
    expect(
      activityProblems(activity({ description: "a".repeat(701) })),
    ).toEqual(["Description is 1 character too long."]);
  });

  it("tells zero hours from hours nobody gave", () => {
    expect(activityProblems(activity({ hours: 0 }))).toEqual([]);
    expect(activityProblems(activity({ hours: null }))).toEqual([
      "No hours yet.",
    ]);
    // The guide allows none for these two.
    for (const kind of ["HONOR", "PUBLICATION"] as const) {
      expect(activityProblems(activity({ kind, hours: null }))).toEqual([]);
    }
  });

  it("asks for everything else AMCAS wants, in one line", () => {
    const bare = { dates: "", organization: "", contact: "" };
    expect(activityProblems(activity(bare))).toEqual([
      "AMCAS also needs dates, an organization and a contact.",
    ]);
    expect(activityProblems(activity({ contact: "" }))).toEqual([
      "AMCAS also needs a contact.",
    ]);
  });

  it("knows where hours still to come aren't allowed", () => {
    const planned = { hours: 0, hoursToCome: 50 };
    expect(activityProblems(activity(planned))).toEqual([]);
    expect(
      activityProblems(activity({ ...planned, kind: "CONFERENCE" })),
    ).toEqual(["AMCAS doesn't take hours still to come for this type."]);
    expect(
      activityProblems(
        activity({ ...planned, isMostMeaningful: true, meaning: "Joy." }),
      ),
    ).toEqual(["One that hasn't started can't be most meaningful."]);
  });

  it("asks why only for the most meaningful ones", () => {
    const tooLong = "a".repeat(1326);
    expect(activityProblems(activity({ meaning: tooLong }))).toEqual([]);
    expect(activityProblems(activity({ isMostMeaningful: true }))).toEqual([
      "Doesn't say why it mattered most.",
    ]);
    expect(
      activityProblems(activity({ isMostMeaningful: true, meaning: tooLong })),
    ).toEqual(["Why it mattered is 1 character too long."]);
  });
});

describe("essays", () => {
  it("says where each one is", () => {
    expect(essayStatusLabel(null)).toBe("No draft here yet");
    expect(essayStatusLabel(essay({ status: "DRAFTING", draft: "" }))).toBe(
      "No draft here yet",
    );
    expect(essayStatusLabel(essay({ status: "TO_REVIEW" }))).toBe(
      "Waiting for you to read",
    );
    expect(
      essayStatusLabel(
        essay({ status: "DRAFTING", draft: "abc", maxLength: 1 }),
      ),
    ).toBe("With the student, 2 characters over");
  });
});

describe("hours", () => {
  const { facts: clinical } = student({ facts: [["CLINICAL_HOURS", "1000"]] });

  it("adds up a kind and allows a small difference", () => {
    const listed = (...hours: (number | null)[]) =>
      hoursToCheck(
        hours.map((count) => activity({ hours: count })),
        clinical,
      );
    expect(listed(500, 400)).toEqual([]);
    expect(listed(500, 399)).toEqual([
      "Clinical: 899 hours here, 1,000 hours on file.",
    ]);
    // The activity itself already says its hours are missing.
    expect(listed(500, null)).toEqual([]);
  });

  it("lets volunteering with patients count on either line", () => {
    const { facts: both } = student({
      facts: [
        ["CLINICAL_HOURS", "300"],
        ["VOLUNTEER_HOURS", "100"],
      ],
    });
    const paid = activity({ hours: 300 });
    const volunteering = activity({ kind: "VOLUNTEER_CLINICAL", hours: 100 });
    expect(hoursToCheck([paid, volunteering], both)).toEqual([]);
    expect(hoursToCheck([paid, { ...volunteering, hours: 300 }], both)).toEqual(
      [],
    );
    // Too few, even if all of it counts here.
    expect(
      hoursToCheck([activity({ hours: 100 }), volunteering], both),
    ).toEqual(["Clinical: 200 hours here, 300 hours on file."]);
  });

  it("shows which side of the experience is thin", () => {
    const spread = spreadOf([
      activity({ hours: 1100 }),
      activity({ kind: "SHADOWING", hours: 50 }),
      activity({ kind: "RESEARCH", hours: null }),
    ]);
    expect(spread).toEqual([
      { name: "Clinical", isEmpty: false, detail: "1,150 hours" },
      { name: "Volunteering", isEmpty: true, detail: "None yet" },
      { name: "Research", isEmpty: false, detail: "Listed, no hours yet" },
      { name: "Leading and teaching", isEmpty: true, detail: "None yet" },
    ]);
  });

  it("counts a type on both sides when it shows both", () => {
    const filled = (kind: ActivityEntry["kind"]) =>
      spreadOf([activity({ kind })])
        .filter(({ isEmpty }) => !isEmpty)
        .map(({ name }) => name);
    expect(filled("VOLUNTEER_CLINICAL")).toEqual(["Clinical", "Volunteering"]);
    expect(filled("HEALTH_ADVOCACY")).toEqual([
      "Volunteering",
      "Leading and teaching",
    ]);
  });

  it("notices hours that no activity explains", () => {
    const research = [activity({ kind: "RESEARCH" })];
    expect(hoursToCheck(research, clinical)).toEqual([
      "Clinical: 1,000 hours on file, none listed here.",
    ]);
    expect(hoursToCheck([], clinical)).toEqual([]);
  });

  it("says nothing when the profile has no clear number", () => {
    const { facts: unclear } = student({
      facts: [["CLINICAL_HOURS", "a lot"]],
    });
    expect(hoursToCheck([activity()], unclear)).toEqual([]);
    expect(hoursToCheck([activity()], student({ facts: [] }).facts)).toEqual(
      [],
    );
  });
});

describe("ready to submit", () => {
  it("never calls something done just because nobody mentioned it", () => {
    const { needed, canFollow } = applicationChecks(facts());
    expect(needed.map(({ label, state }) => [label, state])).toEqual([
      ["Colleges and coursework", "unknown"],
      ["Activities", "todo"],
      ["School list", "todo"],
      ["Personal essay", "todo"],
    ]);
    expect(canFollow.map(({ label, state }) => [label, state])).toEqual([
      ["Letters", "unknown"],
      ["Official transcripts", "unknown"],
      ["MCAT score", "todo"],
    ]);
  });

  it("needs a most meaningful activity once there are two", () => {
    expect(check("Activities", { activities: [read()] })?.state).toBe(
      "unknown",
    );
    const two = [read(), read()];
    expect(check("Activities", { activities: two })).toMatchObject({
      state: "todo",
      detail: "None marked as most meaningful",
    });
  });

  it("only the counselor can say the activities are good enough", () => {
    const listed = { activities: [read()] };
    expect(check("Activities", listed)).toMatchObject({
      state: "unknown",
      detail: "1 activity, no gaps found",
      step: "ACTIVITIES",
    });
    expect(check("Activities", { ...listed, hoursDiffer: true })).toMatchObject(
      { state: "todo", detail: "Hours don't match the profile" },
    );

    // There can be a good reason why the hours differ, but not for a gap.
    const stepsDone = ["ACTIVITIES" as const];
    expect(
      check("Activities", { ...listed, hoursDiffer: true, stepsDone })?.state,
    ).toBe("done");
    const activities = [read({ description: "" })];
    expect(check("Activities", { activities, stepsDone })?.state).toBe("todo");
  });

  it("puts reading what came in before anything else", () => {
    const activities = [read({ description: "" }), read()];
    activities[1]!.isWaiting = true;
    const stepsDone = ["ACTIVITIES" as const];
    expect(check("Activities", { activities, stepsDone })).toMatchObject({
      state: "todo",
      detail: "1 of 2 for you to read",
    });
  });

  it("asks for the MCAT date when there's no score yet", () => {
    expect(check("MCAT score", {})?.detail).toBe(
      "Not on file, and no test date",
    );
    const { facts: planned } = student({
      facts: [["MCAT_DATE", "2027-03-20"]],
    });
    expect(
      check("MCAT score", { mcatDate: planned.MCAT_DATE })?.detail,
    ).toContain("List the test date in AMCAS");
  });

  it("doesn't let coursework be forgotten, because we can't see it", () => {
    const label = "Colleges and coursework";
    expect(check(label, {})?.state).toBe("unknown");
    expect(check(label, { stepsDone: ["COURSEWORK"] })?.state).toBe("done");
  });

  it("only the counselor can say the letters are ready", () => {
    expect(check("Letters", { tasks: [task({})] })).toMatchObject({
      state: "todo",
      detail: "Not finished: Ask two professors",
    });
    // Asking for a letter isn't the same as having it.
    expect(check("Letters", { tasks: [task({ isDone: true })] })).toMatchObject(
      { state: "unknown", detail: "Done so far: Ask two professors" },
    );
    expect(check("Letters", { stepsDone: ["LETTERS"] })?.state).toBe("done");
  });

  it("doesn't call a school list finished because it has a school", () => {
    expect(check("School list", { schoolCount: 1 })).toMatchObject({
      state: "unknown",
      detail: "1 school so far",
    });
    const stepsDone = ["SCHOOL_LIST" as const];
    expect(check("School list", { schoolCount: 9, stepsDone })?.state).toBe(
      "done",
    );
    expect(check("School list", { schoolCount: 0, stepsDone })?.state).toBe(
      "todo",
    );
  });
});

describe("after submitting", () => {
  it("only looks at school essays", () => {
    const schoolEssays = [essay(), essay({ title: "A failure", draft: "" })];
    expect(
      allChecks({ stage: "APPLIED", schoolEssays }).map(({ label }) => label),
    ).toEqual(["Why this school", "A failure"]);
    expect(allChecks({ stage: "INTERVIEWING" })).toEqual([]);
  });

  it("keeps essays that are only known as a task", () => {
    const owed = task({
      kind: "SECONDARY_ESSAY",
      title: "Eastern Virginia essays",
      deadlineId: "eastern-virginia",
    });
    const labels = (changes: Partial<ApplicationFacts>) =>
      allChecks({ stage: "APPLIED", tasks: [owed], ...changes }).map(
        ({ label }) => label,
      );
    expect(labels({})).toEqual(["Eastern Virginia essays"]);
    expect(labels({ schoolEssays: [essay()] })).toEqual([
      "Why this school",
      "Eastern Virginia essays",
    ]);
    // It asks for the next draft of an essay that's listed anyway.
    const next = task({ kind: "SECONDARY_ESSAY", essayId: "duke" });
    expect(labels({ tasks: [next], schoolEssays: [essay()] })).toEqual([
      "Why this school",
    ]);
    // Its own essays are here now, and say more than the task does.
    expect(
      labels({ schoolEssays: [essay({ deadlineId: "eastern-virginia" })] }),
    ).toEqual(["Why this school"]);
  });
});

describe("demo applications", () => {
  it("belong to students who exist", () => {
    const ids = buildDemoCaseload("2026-12-22").students.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(Object.keys(DEMO_APPLICATIONS)));
  });

  it("have finished essays that fit the limit and look like real ones", () => {
    const essays = Object.values(DEMO_APPLICATIONS).flatMap(
      ({ personalEssay }) => personalEssay ?? [],
    );
    for (const { status, draft = "" } of essays) {
      if (!status || status === "DRAFTING") continue;
      expect(draft.length).toBeGreaterThan(3500);
      expect(draft.length).toBeLessThanOrEqual(5300);
    }
  });

  it("keep the task that asks for a next draft beside its essay", () => {
    const { tasks, essays } = buildDemoCaseload("2026-12-22");
    const asking = tasks.filter(({ essayId }) => essayId);
    expect(asking.length).toBeGreaterThan(0);
    for (const { essayId, deadlineId } of asking) {
      const about = essays.find(({ id }) => id === essayId);
      // Left out means it's with the student.
      expect(about?.status).toBeUndefined();
      expect(about?.deadlineId).toBe(deadlineId);
    }
  });
});
