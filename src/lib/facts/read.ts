import { makeIsoDate, type IsoDate } from "@/lib/dates";
import type { FactField, Reading } from "./types";

/**
 * Turns what somebody typed into a value we can compare.
 * Returns null instead of guessing when the text isn't clear.
 */
export function readFact(
  field: FactField,
  rawText: string,
  recordedOn: IsoDate,
): Reading | null {
  switch (field) {
    case "GPA":
      return readGpa(rawText);
    case "MCAT_SCORE":
      return readMcatScore(rawText);
    case "MCAT_DATE":
    case "GRADUATION_DATE":
      return readDate(rawText, recordedOn);
    case "CLINICAL_HOURS":
    case "RESEARCH_HOURS":
    case "VOLUNTEER_HOURS":
      return readHours(rawText);
  }
}

const APPROXIMATE =
  /~|≈|\+|\?|\b(about|around|approx|roughly|maybe|think)|ish\b/i;

function numberReading(value: number, rawText: string): Reading {
  return { kind: "number", value, approximate: APPROXIMATE.test(rawText) };
}

function readGpa(rawText: string): Reading | null {
  const withoutScale = rawText.replace(/(\/|out of)\s*4(\.0+)?\b/gi, "");
  const match = withoutScale.match(/(?<![\d.])([0-4]\.\d{1,2})(?!\d)/);
  const value = Number(match?.[1]);
  return value > 0 && value <= 4 ? numberReading(value, rawText) : null;
}

function readMcatScore(rawText: string): Reading | null {
  // A practice score or a goal is not a result.
  if (
    /practice|diagnostic|\bfl\s?\d|goal|target|aim|hop(e|ing)/i.test(rawText)
  ) {
    return null;
  }
  const value = Number(rawText.match(/(?<!\d)(4[7-9]\d|5[0-2]\d)(?!\d)/)?.[1]);
  return value >= 472 && value <= 528 ? numberReading(value, rawText) : null;
}

function readHours(rawText: string): Reading | null {
  if (/^\s*(none|zero|n\/a yet)\b/i.test(rawText)) {
    return { kind: "number", value: 0, approximate: false };
  }
  // "10 hrs/week" is a pace and "2 years" is a length. Neither is a total.
  if (/(\/|per|a|each)\s*(wk|week|mo|month|day)\b|weekly/i.test(rawText)) {
    return null;
  }
  const match = rawText
    .replace(/(\d),(?=\d{3})/g, "$1")
    .match(
      /(\d+(?:\.\d+)?)\s*(k\b)?\s*(?:[-–]\s*\d+)?\s*(years?|yrs?|months?)?/i,
    );
  if (!match || match[3]) return null;
  const isRange = /\d\s*[-–]\s*\d/.test(rawText);
  const value = Number(match[1]) * (match[2] ? 1000 : 1);
  return {
    kind: "number",
    value,
    approximate: isRange || APPROXIMATE.test(rawText),
  };
}

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = `\\b(${MONTHS.join("|")})[a-z]*\\.?`;

function readDate(rawText: string, recordedOn: IsoDate): Reading | null {
  const approximate = APPROXIMATE.test(rawText);
  const asReading = (value: IsoDate | null, vague = false): Reading | null =>
    value === null
      ? null
      : { kind: "date", value, approximate: approximate || vague };

  const iso = rawText.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return asReading(
      makeIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3])),
    );
  }

  // US order: month/day/year.
  const slashes = rawText.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/);
  if (slashes) {
    const year = Number(slashes[3]) + (slashes[3]?.length === 2 ? 2000 : 0);
    return asReading(makeIsoDate(year, Number(slashes[1]), Number(slashes[2])));
  }

  const monthDay = rawText.match(
    new RegExp(
      `${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`,
      "i",
    ),
  );
  if (monthDay) {
    const month = monthNumber(monthDay[1]);
    const day = Number(monthDay[2]);
    if (monthDay[3]) {
      return asReading(makeIsoDate(Number(monthDay[3]), month, day));
    }
    // No year given: take the next one after it was written down.
    const year = Number(recordedOn.slice(0, 4));
    const sameYear = makeIsoDate(year, month, day);
    return sameYear && sameYear >= recordedOn
      ? asReading(sameYear)
      : asReading(makeIsoDate(year + 1, month, day));
  }

  // Month only: use the 1st, so we warn early rather than late.
  const monthYear = rawText.match(new RegExp(`${MONTH}\\s+(\\d{4})\\b`, "i"));
  if (monthYear) {
    return asReading(
      makeIsoDate(Number(monthYear[2]), monthNumber(monthYear[1]), 1),
      true,
    );
  }
  return null;
}

function monthNumber(name = ""): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}
