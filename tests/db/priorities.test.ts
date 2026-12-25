import { afterAll, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { inReviewOrder, prioritize } from "@/lib/priority/prioritize";
import type { Group } from "@/lib/priority/types";
import { snapshotInclude, toSnapshot } from "@/server/caseload/snapshot";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const db = getDb();
afterAll(() => db.$disconnect());

const NEEDS_YOU_NOW = [
  "Amara Okafor",
  "Daniel Reyes",
  "Hannah Lindqvist",
  "Jordan Blake",
  "Leila Haddad",
  "Marcus Whitfield",
  "Priya Raman",
  "Sofia Marchetti",
  "Toby Nguyen",
];

async function review(today: string) {
  await resetDemoData(db, today);
  const rows = await db.student.findMany({ include: snapshotInclude });
  const entries = inReviewOrder(
    rows.map((row) => {
      const student = toSnapshot(row, today);
      return { student, priority: prioritize(student, today) };
    }),
  );
  return (group: Group) =>
    entries
      .filter((entry) => entry.priority.group === group)
      .map((entry) => entry.student.name);
}

// Sessions and interviews move off weekends, so check a whole week.
it.each([0, 1, 2, 3, 4, 5, 6])(
  "tells the same story when the demo is loaded %i days later",
  async (days) => {
    const group = await review(addDays("2026-12-22", days));
    expect(group("now").sort()).toEqual(NEEDS_YOU_NOW);
    expect(group("soon")).toHaveLength(10);
    expect(group("on-track")).toHaveLength(17);
  },
);

it("starts with the student whose deadline has already passed", async () => {
  const group = await review("2026-12-22");
  expect(group("now")[0]).toBe("Hannah Lindqvist");
});
