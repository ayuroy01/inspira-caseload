import { describe, expect, it } from "vitest";
import { readFact } from "@/lib/facts/read";
import type { FactField } from "@/lib/facts/types";

const RECORDED = "2026-12-01";
const read = (field: FactField, text: string) => {
  const reading = readFact(field, text, RECORDED);
  return reading && [reading.value, reading.approximate ? "about" : "exact"];
};

describe("GPA", () => {
  it.each([
    ["3.72", [3.72, "exact"]],
    ["3.72/4.0", [3.72, "exact"]],
    ["3.5 out of 4", [3.5, "exact"]],
    ["cum 3.61, science 3.4", [3.61, "exact"]],
    ["3.7ish", [3.7, "about"]],
    ["I think 3.6?", [3.6, "about"]],
    ["4.0", [4, "exact"]],
  ])("reads %j", (text, expected) => {
    expect(read("GPA", text)).toEqual(expected);
  });

  it.each(["88%", "4.7 weighted", "good", "37", "B+ average"])(
    "won't guess at %j",
    (text) => expect(read("GPA", text)).toBeNull(),
  );
});

describe("MCAT score", () => {
  it.each([
    ["512", [512, "exact"]],
    ["512 (129/126/129/128)", [512, "exact"]],
    ["retook it, 509", [509, "exact"]],
  ])("reads %j", (text, expected) => {
    expect(read("MCAT_SCORE", text)).toEqual(expected);
  });

  it.each([
    "513 on a practice test",
    "FL3: 508",
    "aiming for 515",
    "530",
    "waiting",
  ])("doesn't count %j as a result", (text) =>
    expect(read("MCAT_SCORE", text)).toBeNull(),
  );
});

describe("hours", () => {
  it.each([
    ["1,200", [1200, "exact"]],
    ["350 hrs", [350, "exact"]],
    ["~200", [200, "about"]],
    ["400+ (ER scribe)", [400, "about"]],
    ["1.2k hours", [1200, "exact"]],
    ["200-300 hrs", [200, "about"]],
    ["none yet", [0, "exact"]],
  ])("reads %j", (text, expected) => {
    expect(read("CLINICAL_HOURS", text)).toEqual(expected);
  });

  it.each([
    "10 hrs/week",
    "8 hours a week since May",
    "2 years",
    "2-3 yrs",
    "a lot",
  ])("won't turn %j into a total", (text) =>
    expect(read("CLINICAL_HOURS", text)).toBeNull(),
  );
});

describe("dates", () => {
  it.each([
    ["2027-01-15", ["2027-01-15", "exact"]],
    ["1/15/27", ["2027-01-15", "exact"]],
    ["01/15/2027", ["2027-01-15", "exact"]],
    ["January 15, 2027", ["2027-01-15", "exact"]],
    ["Jan 15th", ["2027-01-15", "exact"]],
    ["Dec 20", ["2026-12-20", "exact"]],
    ["April 2027", ["2027-04-01", "about"]],
    ["maybe 4/9/27", ["2027-04-09", "about"]],
  ])("reads %j", (text, expected) => {
    expect(read("MCAT_DATE", text)).toEqual(expected);
  });

  it.each(["sometime in spring", "2/30/27", "13/1/27", "TBD", "after finals"])(
    "won't guess at %j",
    (text) => expect(read("MCAT_DATE", text)).toBeNull(),
  );
});
