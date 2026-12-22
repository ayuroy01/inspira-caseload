import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  makeIsoDate,
  mondayOf,
  todayIn,
} from "@/lib/dates";

describe("dates", () => {
  it("uses the counselor's day, not the server's", () => {
    const lateEvening = new Date("2026-12-23T03:30:00Z");
    expect(todayIn("America/New_York", lateEvening)).toBe("2026-12-22");
    expect(todayIn("UTC", lateEvening)).toBe("2026-12-23");
  });

  it("crosses years, leap days and clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
    expect(daysBetween("2027-01-02", "2026-12-31")).toBe(-2);
  });

  it("finds Monday from any day of the week", () => {
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(mondayOf("2026-12-22")).toBe("2026-12-21");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
  });

  it("rejects days that don't exist", () => {
    expect(makeIsoDate(2027, 2, 30)).toBeNull();
    expect(makeIsoDate(2027, 13, 1)).toBeNull();
  });
});
