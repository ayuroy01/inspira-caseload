import { describe, expect, it } from "vitest";
import { resolveFact } from "@/lib/facts/resolve";
import type { FactRecord } from "@/lib/facts/types";

const TODAY = "2026-12-22";
let nextId = 0;
const fact = (rawText: string, rest: Partial<FactRecord> = {}): FactRecord => ({
  id: `f${nextId++}`,
  field: "GPA",
  rawText,
  source: "INTAKE_FORM",
  recordedOn: "2026-12-01",
  confirmedOn: null,
  ...rest,
});
const resolve = (...facts: FactRecord[]) => {
  const result = resolveFact(facts, TODAY);
  return "reading" in result
    ? {
        state: result.state,
        value: result.reading.value,
        disagreeing: result.disagreeing.map((other) => other.rawText),
        outOfDate: result.outOfDate,
      }
    : { state: result.state };
};

describe("resolveFact", () => {
  it("says missing when nobody told us", () => {
    expect(resolve()).toEqual({ state: "missing" });
  });

  it("keeps the words when it can't read them", () => {
    expect(resolveFact([fact("pretty good")], TODAY)).toMatchObject({
      state: "unreadable",
      fact: { rawText: "pretty good" },
    });
  });

  it("uses the newest value and reports who disagrees", () => {
    expect(
      resolve(
        fact("3.8", { recordedOn: "2026-10-01" }),
        fact("3.5", { source: "OFFICIAL_RECORD" }),
      ),
    ).toMatchObject({ state: "conflict", value: 3.5, disagreeing: ["3.8"] });
  });

  it("treats a newer note from the same source as an update", () => {
    expect(
      resolve(fact("3.4", { recordedOn: "2026-06-01" }), fact("3.5")),
    ).toMatchObject({ state: "known", value: 3.5 });
  });

  it("lets a rough value match a precise one", () => {
    expect(
      resolve(fact("3.7ish"), fact("3.74", { source: "OFFICIAL_RECORD" })),
    ).toMatchObject({ state: "known" });
  });

  it("falls back to an older value when the newest can't be read", () => {
    expect(
      resolve(
        fact("3.6", { recordedOn: "2026-10-01" }),
        fact("went up a bit!", { source: "EMAIL" }),
      ),
    ).toMatchObject({ state: "known", value: 3.6 });
  });

  describe("once confirmed", () => {
    const confirmed = fact("3.8", {
      recordedOn: "2026-10-01",
      confirmedOn: "2026-12-05",
    });

    it("beats a newer value and ends the conflict", () => {
      expect(
        resolve(confirmed, fact("3.5", { source: "SPREADSHEET" })),
      ).toMatchObject({ state: "known", value: 3.8 });
    });

    it("reopens only when something newer disagrees", () => {
      expect(
        resolve(
          confirmed,
          fact("3.6", { source: "EMAIL", recordedOn: "2026-12-20" }),
        ),
      ).toMatchObject({ state: "conflict", value: 3.8, disagreeing: ["3.6"] });
    });
  });

  describe("hours", () => {
    const hours = (text: string, rest: Partial<FactRecord>) =>
      fact(text, { field: "CLINICAL_HOURS", ...rest });

    it("expects them to grow", () => {
      expect(
        resolve(
          hours("200", { recordedOn: "2026-08-01" }),
          hours("350", { source: "EMAIL" }),
        ),
      ).toMatchObject({ state: "known", value: 350 });
    });

    it("questions them when they shrink", () => {
      expect(
        resolve(
          hours("600", { recordedOn: "2026-08-01" }),
          hours("350", { source: "EMAIL" }),
        ),
      ).toMatchObject({ state: "conflict", value: 350, disagreeing: ["600"] });
    });
  });

  it("marks old values out of date, unless they never change", () => {
    const old = { recordedOn: "2026-05-01" };
    expect(resolve(fact("3.6", old))).toMatchObject({ outOfDate: true });
    expect(resolve(fact("511", { ...old, field: "MCAT_SCORE" }))).toMatchObject(
      { outOfDate: false },
    );
  });

  it("gives the same answer whatever order the facts arrive in", () => {
    const a = fact("3.8");
    const b = fact("3.5", { source: "EMAIL" });
    expect(resolveFact([a, b], TODAY)).toEqual(resolveFact([b, a], TODAY));
  });
});
