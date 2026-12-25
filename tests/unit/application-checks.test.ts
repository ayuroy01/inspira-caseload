import { describe, expect, it } from "vitest";
import {
  activityProblems,
  applicationChecks,
  essayStatusLabel,
  type ActivityEntry,
  type ApplicationFacts,
  type EssayDraft,
} from "@/lib/application/checks";
import { buildDemoCaseload } from "@/server/demo/caseload";
import { DEMO_APPLICATIONS } from "@/server/demo/applications";

const activity = (changes: Partial<ActivityEntry> = {}): ActivityEntry => ({
  title: "Clinic volunteer",
  hours: 120,
  description: "Checked patients in.",
  isMostMeaningful: false,
  meaning: "",
  ...changes,
});
const essay = (changes: Partial<EssayDraft> = {}): EssayDraft => ({
  title: "Why this school",
  status: "FINAL",
  draft: "Because.",
  maxLength: 100,
  ...changes,
});
const facts = (changes: Partial<ApplicationFacts> = {}): ApplicationFacts => ({
  stage: "WRITING",
  personalEssay: null,
  schoolEssays: [],
  activities: [],
  tasks: [],
  mcatScore: { state: "missing" },
  schoolCount: 0,
  ...changes,
});
const check = (label: string, changes: Partial<ApplicationFacts>) =>
  applicationChecks(facts(changes)).find((item) => item.label === label);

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
    expect(essayStatusLabel(null)).toBe("Not started");
    expect(essayStatusLabel(essay({ status: "DRAFTING", draft: "" }))).toBe(
      "Not started",
    );
    expect(essayStatusLabel(essay({ status: "TO_REVIEW" }))).toBe(
      "Waiting for you to read",
    );
    expect(
      essayStatusLabel(
        essay({ status: "DRAFTING", draft: "abc", maxLength: 1 }),
      ),
    ).toBe("Still being written, 2 characters over");
  });
});

describe("ready to submit", () => {
  it("never calls something done just because nobody mentioned it", () => {
    const states = applicationChecks(facts()).map(({ state }) => state);
    expect(states).toEqual([
      "todo",
      "todo",
      "unknown",
      "unknown",
      "todo",
      "todo",
    ]);
  });

  it("needs a most meaningful activity once there are two", () => {
    expect(check("Activities", { activities: [activity()] })?.state).toBe(
      "done",
    );
    const two = [activity(), activity()];
    expect(check("Activities", { activities: two })).toMatchObject({
      state: "todo",
      detail: "None marked as most meaningful",
    });
  });

  it("follows the task for letters", () => {
    const letters = (isDone: boolean) =>
      check("Letters", {
        tasks: [{ kind: "LETTERS", title: "Ask two professors", isDone }],
      });
    expect(letters(false)).toMatchObject({
      state: "todo",
      detail: "Not finished: Ask two professors",
    });
    expect(letters(true)?.state).toBe("done");
  });

  it("only looks at school essays once the application is in", () => {
    const applied = facts({
      stage: "APPLIED",
      schoolEssays: [essay(), essay({ title: "A failure", draft: "" })],
    });
    expect(applicationChecks(applied).map(({ label }) => label)).toEqual([
      "Why this school",
      "A failure",
    ]);
    expect(applicationChecks(facts({ stage: "INTERVIEWING" }))).toEqual([]);
  });
});

describe("demo applications", () => {
  it("belong to students who exist", () => {
    const ids = buildDemoCaseload("2026-12-22").students.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(Object.keys(DEMO_APPLICATIONS)));
  });
});
