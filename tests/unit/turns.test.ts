import { describe, expect, it } from "vitest";
import {
  draftArrived,
  draftNumber,
  isWaitingAfter,
  nextDraft,
  nextDueAfter,
  statusAfter,
  versionArrived,
} from "@/lib/application/turns";
import type { Essay } from "@/lib/requests";

const essay = (changes: Partial<Essay> = {}): Essay => ({
  kind: "PERSONAL",
  title: "Personal essay",
  maxLength: 5300,
  status: "DRAFTING",
  draft: "First words.",
  feedback: "",
  receivedOn: null,
  deadlineId: null,
  earlierDrafts: [],
  nextDue: null,
  ...changes,
});

describe("whose turn it is", () => {
  const empty = essay({ draft: "" });
  const waiting = essay({ status: "TO_REVIEW" });

  it("a first draft waits for the counselor", () => {
    expect(statusAfter(empty, { draft: "Hello.", feedback: "" })).toBe(
      "TO_REVIEW",
    );
    expect(statusAfter(empty, { draft: "  ", feedback: "" })).toBe("DRAFTING");
  });

  it("feedback hands it back, and clearing the feedback undoes that", () => {
    const words = { draft: "First words." };
    expect(statusAfter(waiting, { ...words, feedback: "More." })).toBe(
      "DRAFTING",
    );
    expect(statusAfter(waiting, { ...words, feedback: " " })).toBe("TO_REVIEW");
    // A draft and its feedback can also come in together.
    const both = { draft: "Hello.", feedback: "More." };
    expect(statusAfter(empty, both)).toBe("DRAFTING");
    expect(statusAfter(empty, { ...both, feedback: "" })).toBe("TO_REVIEW");
  });

  it("nothing typed changes a final one", () => {
    const final = essay({ status: "FINAL" });
    expect(statusAfter(final, { draft: "x", feedback: "y" })).toBe("FINAL");
  });

  it("works the same for an activity", () => {
    const listed = { receivedOn: null, description: "", feedback: "" };
    const sang = { description: "Sang.", feedback: "" };
    expect(isWaitingAfter(listed, sang)).toBe(true);
    expect(isWaitingAfter(listed, { ...sang, feedback: "Where?" })).toBe(false);
    // Fixing a typo isn't a new version. Rewriting after feedback is.
    const read = { ...sang, receivedOn: null };
    const typed = { description: "Sang alto.", feedback: "" };
    expect(isWaitingAfter(read, typed)).toBe(false);
    const answered = { ...read, feedback: "Where?" };
    expect(isWaitingAfter(answered, { ...typed, feedback: "Where?" })).toBe(
      true,
    );
  });
});

describe("the next draft", () => {
  it("puts this one away with its feedback and a number", () => {
    const next = nextDraft(essay({ feedback: "More.", nextDue: "2027-01-05" }));
    expect(next).toMatchObject({
      status: "TO_REVIEW",
      draft: "",
      feedback: "",
      nextDue: null,
      earlierDrafts: [{ number: 1, draft: "First words.", feedback: "More." }],
    });
    expect(draftNumber(next)).toBe(2);
  });

  it("keeps the last five, and keeps counting", () => {
    let current = essay();
    for (let n = 0; n < 7; n++) current = nextDraft(current);
    expect(current.earlierDrafts.map(({ number }) => number)).toEqual([
      3, 4, 5, 6, 7,
    ]);
    expect(draftNumber(current)).toBe(8);
  });

  it("is due in a week, or by the deadline when that's sooner", () => {
    const before = { feedback: "", nextDue: null };
    const due = (deadline: string | null) =>
      nextDueAfter(before, { feedback: "More." }, "2026-12-22", deadline);
    expect(due(null)).toBe("2026-12-29");
    expect(due("2027-01-20")).toBe("2026-12-29");
    expect(due("2026-12-26")).toBe("2026-12-26");
    expect(due("2026-12-20")).toBe("2026-12-23");
  });
});

describe("when the next one is due", () => {
  const after = (nextDue: string | null, feedback: string) =>
    nextDueAfter({ feedback: "More.", nextDue }, { feedback }, "2026-12-22");

  it("stays as it was, unless new feedback finds a day that has passed", () => {
    expect(after("2026-12-20", "More.")).toBe("2026-12-20");
    expect(after("2026-12-23", "Much more.")).toBe("2026-12-23");
    expect(after("2026-12-20", "Much more.")).toBe("2026-12-29");
    expect(after(null, "More.")).toBeNull();
    expect(after(null, "")).toBeNull();
  });
});

describe("whether a draft came in", () => {
  const before = essay({ feedback: "More." });

  it("counts a new one, even when it's answered in the same save", () => {
    const next = { ...nextDraft(before), draft: "Second words." };
    expect(draftArrived(before, next)).toBe(true);
    const answered: Essay = { ...next, status: "DRAFTING", feedback: "Good." };
    expect(draftArrived(before, answered)).toBe(true);
    expect(draftArrived(null, essay({ feedback: "More." }))).toBe(true);
    expect(draftArrived(essay({ draft: "" }), essay())).toBe(true);
  });

  it("counts one that became final", () => {
    expect(draftArrived(before, essay({ status: "FINAL" }))).toBe(true);
  });

  it("doesn't count feedback, small edits or an empty one", () => {
    expect(draftArrived(before, essay({ feedback: "Much more." }))).toBe(false);
    expect(draftArrived(before, { ...before, draft: "First word." })).toBe(
      false,
    );
    expect(draftArrived(before, essay({ draft: "" }))).toBe(false);
    expect(draftArrived(null, essay({ draft: "" }))).toBe(false);
  });

  it("works the same for an activity", () => {
    const asked = {
      description: "Sang.",
      feedback: "Where?",
      receivedOn: null,
    };
    const back = { ...asked, description: "Sang in Rome." };
    expect(versionArrived(asked, { ...back, receivedOn: "2026-12-22" })).toBe(
      true,
    );
    expect(versionArrived(asked, { ...back, feedback: "Lovely." })).toBe(true);
    expect(versionArrived(asked, { ...asked, feedback: "When?" })).toBe(false);
  });
});
