import { describe, expect, it } from "vitest";
import { changesBetween, type Change } from "@/lib/application/changes";
import { DEMO_APPLICATIONS } from "@/server/demo/applications";

const marked = (changes: Change[] | null) =>
  changes
    ?.map(({ kind, text }) =>
      kind === "same" ? text : `${kind === "added" ? "+" : "-"}[${text}]`,
    )
    .join("");
const sideOf = (changes: Change[] | null, without: Change["kind"]) =>
  changes
    ?.filter(({ kind }) => kind !== without)
    .map(({ text }) => text)
    .join("");

describe("changes between two drafts", () => {
  it("marks words that were added, removed or replaced", () => {
    expect(marked(changesBetween("I like it here.", "I love it here."))).toBe(
      "I -[like ]+[love ]it here.",
    );
    expect(marked(changesBetween("One two.", "One two. Three."))).toBe(
      "One two. +[Three.]",
    );
    expect(marked(changesBetween("Well, one two.", "one two."))).toBe(
      "-[Well, ]one two.",
    );
    // The first "I" is part of what was cut, not of what stayed.
    expect(marked(changesBetween("I think so. I ran.", "I ran."))).toBe(
      "-[I think so. ]I ran.",
    );
  });

  it("doesn't mark a word that stayed next to a cut", () => {
    const before = "I met Mr. A and he sang. Mr. A drove the bus to town.";
    const after = "Mr. A drove the bus to town. We ate.";
    expect(marked(changesBetween(before, after))).toBe(
      "-[I met Mr. A and he sang. ]Mr. A drove the bus to town. +[We ate.]",
    );
  });

  it("keeps a space where a draft's last word meets the next change", () => {
    expect(marked(changesBetween("I sat. We ate.", "I sat."))).toBe(
      "I sat.-[ We ate.]",
    );
    expect(
      marked(changesBetween("I want to be a doctor.", "I want to be there.")),
    ).toBe("I want to be -[a doctor. ]+[there.]");
  });

  it("shows a rewritten sentence in one piece", () => {
    const before = "She was kind. It taught me a lot about me.\n\nThen I left.";
    const after = "She was kind. She asked me about the bus.\n\nThen I left.";
    expect(marked(changesBetween(before, after))).toBe(
      "She was kind. -[It taught me a lot about me. ]+[She asked me about the bus.\n\n]Then I left.",
    );
  });

  it("sees no change in spaces and line breaks", () => {
    const changes = changesBetween("One two.\nThree.", "One  two.\n\nThree.");
    expect(changes?.every(({ kind }) => kind === "same")).toBe(true);
  });

  it("gives up when the text is new, or far too long", () => {
    expect(changesBetween("a b c d e f", "u v w x y z")).toBeNull();
    expect(changesBetween("a ".repeat(3000), "a ".repeat(3000))).toBeNull();
    expect(changesBetween("", "")).toEqual([]);
  });

  it("keeps every word of both drafts in the demo", () => {
    const { draft = "", earlierDrafts = [] } =
      DEMO_APPLICATIONS["olivia-ferreira"]!.personalEssay!;
    const before = earlierDrafts.at(-1)!.draft;
    const changes = changesBetween(before, draft);
    expect(sideOf(changes, "removed")).toBe(draft);
    expect(sideOf(changes, "added")?.split(/\s+/)).toEqual(before.split(/\s+/));
    // The opening was cut, and one sentence rewritten. Nothing else.
    expect(changes?.map(({ kind }) => kind)).toEqual([
      "removed",
      "same",
      "removed",
      "added",
      "same",
    ]);
  });
});
