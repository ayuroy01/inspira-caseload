import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fromIsoDate } from "@/lib/dates";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const db = getDb();
const TODAY = "2026-12-22";

beforeAll(() => resetDemoData(db, TODAY));
afterAll(() => db.$disconnect());

describe("resetting the demo", () => {
  it("removes edits and always ends with the same 36 students", async () => {
    await db.student.create({
      data: { firstName: "Extra", lastName: "Person", stage: "WRITING" },
    });
    await db.task.deleteMany({ where: { studentId: "priya-raman" } });

    await resetDemoData(db, TODAY);

    expect(await db.student.count()).toBe(36);
    expect(await db.task.count({ where: { studentId: "priya-raman" } })).toBe(
      2,
    );
  });

  it("copes with several resets at the same moment", async () => {
    await Promise.all([1, 2, 3, 4].map(() => resetDemoData(db, TODAY)));
    expect(await db.student.count()).toBe(36);
  });
});

describe("rules the database enforces", () => {
  const recordedOn = fromIsoDate(TODAY);

  it("allows only one confirmed value per field", async () => {
    const confirmed = (rawText: string) =>
      db.fact.create({
        data: {
          studentId: "mei-ling-zhao",
          field: "GPA",
          source: "EMAIL",
          rawText,
          recordedOn,
          confirmedOn: recordedOn,
        },
      });
    await confirmed("3.52");
    await expect(confirmed("3.8")).rejects.toThrow();
  });

  it("rejects blank names and blank facts", async () => {
    await expect(
      db.student.create({
        data: { firstName: "  ", lastName: "Test", stage: "WRITING" },
      }),
    ).rejects.toThrow("Student_name_not_blank");
    await expect(
      db.fact.create({
        data: {
          studentId: "mei-ling-zhao",
          field: "GPA",
          source: "EMAIL",
          rawText: " ",
          recordedOn,
        },
      }),
    ).rejects.toThrow("Fact_rawText_not_blank");
  });

  it("allows one review per student per week, dated on a Monday", async () => {
    const review = (weekOf: string) =>
      db.review.create({
        data: { studentId: "noor-rahimi", weekOf: fromIsoDate(weekOf) },
      });
    await review("2026-12-21");
    await expect(review("2026-12-21")).rejects.toThrow();
    await expect(review("2026-12-22")).rejects.toThrow(
      "Review_weekOf_is_monday",
    );
  });

  it("deletes a student's records with the student", async () => {
    await db.student.delete({ where: { id: "marcus-whitfield" } });
    const where = { studentId: "marcus-whitfield" };
    expect(
      await Promise.all([
        db.fact.count({ where }),
        db.task.count({ where }),
        db.deadline.count({ where }),
        db.session.count({ where }),
        db.targetSchool.count({ where }),
      ]),
    ).toEqual([0, 0, 0, 0, 0]);
  });
});
