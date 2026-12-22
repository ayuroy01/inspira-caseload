import type { FactField, FactSource } from "@/generated/prisma/enums";
import type { IsoDate } from "@/lib/dates";

export type { FactField, FactSource };

/** One thing somebody wrote down about a student. */
export type FactRecord = {
  id: string;
  field: FactField;
  rawText: string;
  source: FactSource;
  recordedOn: IsoDate;
  confirmedOn: IsoDate | null;
};

/** What we understood from the text. `approximate` covers "about", "~", "200+". */
export type Reading =
  | { kind: "number"; value: number; approximate: boolean }
  | { kind: "date"; value: IsoDate; approximate: boolean };

export type ResolvedFact =
  /** Nobody has told us. */
  | { state: "missing" }
  /** Something was written, but it isn't a usable value. */
  | { state: "unreadable"; fact: FactRecord }
  | {
      /** `conflict` means another source says something different. */
      state: "known" | "conflict";
      fact: FactRecord;
      reading: Reading;
      disagreeing: FactRecord[];
      /** True when it's old enough to be worth asking again. */
      outOfDate: boolean;
    };
