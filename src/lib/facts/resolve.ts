import { daysBetween, type IsoDate } from "@/lib/dates";
import { readFact } from "./read";
import type { FactField, FactRecord, Reading, ResolvedFact } from "./types";

/** After this long, a value that keeps changing is worth asking about again. */
export const OUT_OF_DATE_AFTER_DAYS = 180;

const KEEPS_CHANGING: ReadonlySet<FactField> = new Set([
  "GPA",
  "CLINICAL_HOURS",
  "RESEARCH_HOURS",
  "VOLUNTEER_HOURS",
]);

const HOURS: ReadonlySet<FactField> = new Set([
  "CLINICAL_HOURS",
  "RESEARCH_HOURS",
  "VOLUNTEER_HOURS",
]);

type ReadableFact = { fact: FactRecord; reading: Reading };

/**
 * Decides which value to use for one field of one student.
 *
 * 1. The value the counselor confirmed wins.
 * 2. Otherwise the newest readable one wins.
 * 3. If another source disagrees, we still pick one but say so.
 */
export function resolveFact(facts: FactRecord[], today: IsoDate): ResolvedFact {
  const newestFirst = [...facts].sort(
    (a, b) =>
      b.recordedOn.localeCompare(a.recordedOn) || a.id.localeCompare(b.id),
  );
  const newest = newestFirst[0];
  if (!newest) return { state: "missing" };

  const readable = newestFirst.flatMap((fact): ReadableFact[] => {
    const reading = readFact(fact.field, fact.rawText, fact.recordedOn);
    return reading ? [{ fact, reading }] : [];
  });
  const confirmed = readable.find(({ fact }) => fact.confirmedOn !== null);
  const chosen = confirmed ?? readable[0];
  if (!chosen) return { state: "unreadable", fact: newest };

  const disagreeing = latestFromEachSource(readable)
    .filter(({ fact }) => fact.id !== chosen.fact.id)
    // Once confirmed, only something newer can reopen the question.
    .filter(
      ({ fact }) =>
        !confirmed || fact.recordedOn > (confirmed.fact.confirmedOn ?? ""),
    )
    .filter((other) => !agrees(chosen, other))
    .map(({ fact }) => fact);

  const lastChecked = chosen.fact.confirmedOn ?? chosen.fact.recordedOn;
  return {
    state: disagreeing.length > 0 ? "conflict" : "known",
    fact: chosen.fact,
    reading: chosen.reading,
    disagreeing,
    outOfDate:
      KEEPS_CHANGING.has(chosen.fact.field) &&
      daysBetween(lastChecked, today) > OUT_OF_DATE_AFTER_DAYS,
  };
}

/** A newer note from the same source is an update, not a disagreement. */
function latestFromEachSource(newestFirst: ReadableFact[]): ReadableFact[] {
  const seen = new Set<string>();
  return newestFirst.filter(({ fact }) => {
    if (seen.has(fact.source)) return false;
    seen.add(fact.source);
    return true;
  });
}

function agrees(a: ReadableFact, b: ReadableFact): boolean {
  const eitherApproximate = a.reading.approximate || b.reading.approximate;

  if (a.reading.kind === "date" || b.reading.kind === "date") {
    const [x, y] = [String(a.reading.value), String(b.reading.value)];
    return eitherApproximate ? x.slice(0, 7) === y.slice(0, 7) : x === y;
  }

  const gap = Math.abs(a.reading.value - b.reading.value);
  if (HOURS.has(a.fact.field)) {
    // Hours add up over time, so a bigger number later on is expected.
    const [older, newer] =
      a.fact.recordedOn <= b.fact.recordedOn ? [a, b] : [b, a];
    if (newer.reading.value >= older.reading.value) return true;
    return eitherApproximate && gap <= Number(older.reading.value) * 0.1;
  }
  if (a.fact.field === "GPA" && eitherApproximate) return gap <= 0.05 + 1e-9;
  return gap < 1e-9;
}
