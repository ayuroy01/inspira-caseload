/** A calendar day as YYYY-MM-DD. No time zone, so it can't shift by a day. */
export type IsoDate = string;

const MS_PER_DAY = 86_400_000;

export function toIsoDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function fromIsoDate(iso: IsoDate): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Today's date where the counselor is, whatever time zone the server uses. */
export function todayIn(timeZone: string, now = new Date()): IsoDate {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  return toIsoDate(new Date(fromIsoDate(iso).getTime() + days * MS_PER_DAY));
}

/** Days from one date to another. Negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round(
    (fromIsoDate(to).getTime() - fromIsoDate(from).getTime()) / MS_PER_DAY,
  );
}

export function mondayOf(iso: IsoDate): IsoDate {
  const weekday = fromIsoDate(iso).getUTCDay();
  return addDays(iso, weekday === 0 ? -6 : 1 - weekday);
}

/** Builds a date, or returns null for days that don't exist, like Feb 30. */
export function makeIsoDate(
  year: number,
  month: number,
  day: number,
): IsoDate | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const isReal =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return isReal ? toIsoDate(date) : null;
}
