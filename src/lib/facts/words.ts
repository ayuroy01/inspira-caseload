import type { FactField, FactRecord, FactSource } from "./types";

export const FIELD_NAMES: Record<FactField, string> = {
  GPA: "GPA",
  MCAT_SCORE: "MCAT score",
  MCAT_DATE: "MCAT date",
  GRADUATION_DATE: "Graduation",
  CLINICAL_HOURS: "Clinical hours",
  RESEARCH_HOURS: "Research hours",
  VOLUNTEER_HOURS: "Volunteer hours",
};

export const SOURCE_NAMES: Record<FactSource, string> = {
  INTAKE_FORM: "intake form",
  SPREADSHEET: "spreadsheet",
  EMAIL: "email",
  SESSION_NOTE: "session note",
  OFFICIAL_RECORD: "official record",
};

/** The name mid-sentence: "clinical hours", but still "GPA" and "MCAT date". */
export function fieldInSentence(field: FactField): string {
  const name = FIELD_NAMES[field];
  return /^[A-Z]{2}/.test(name)
    ? name
    : name.charAt(0).toLowerCase() + name.slice(1);
}

/** "3.52 (official record)", exactly as it was written. */
export function inTheirWords(fact: FactRecord): string {
  return `${fact.rawText} (${SOURCE_NAMES[fact.source]})`;
}
