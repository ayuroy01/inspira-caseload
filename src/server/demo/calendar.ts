import { addDays, fromIsoDate, type IsoDate } from "@/lib/dates";

/** Dates for the demo, all worked out from today so it never looks stale. */
export function demoCalendar(today: IsoDate) {
  const year = Number(today.slice(0, 4));
  // AMCAS opens each May, so from May on the "current" applicants are the ones
  // who will start medical school next year.
  const currentCycle = today.slice(5) >= "05-01" ? year + 1 : year;
  const nextCycle = currentCycle + 1;

  const written = (day: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
      fromIsoDate(addDays(today, day)),
    );

  return {
    today,
    currentCycle,
    nextCycle,
    // The AAMC hasn't published these yet; last cycle's were May 5 and May 28.
    nextAmcasOpens: `${currentCycle}-05-05`,
    nextAmcasSubmits: `${currentCycle}-05-28`,
    /** 1/15/27 */
    slashes: (day: number) =>
      written(day, { month: "numeric", day: "numeric", year: "2-digit" }),
    /** January 15, 2027 */
    long: (day: number) =>
      written(day, { month: "long", day: "numeric", year: "numeric" }),
    /** April 2027 */
    monthYear: (day: number) =>
      written(day, { month: "long", year: "numeric" }),
  };
}

export type DemoCalendar = ReturnType<typeof demoCalendar>;
