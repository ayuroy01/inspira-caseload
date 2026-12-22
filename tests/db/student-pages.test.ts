import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getStudentDetail } from "@/server/caseload/student-detail";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const db = getDb();
const TODAY = "2026-12-22";
const NOW = new Date("2026-12-22T15:00:00Z");

beforeAll(() => resetDemoData(db, TODAY));
afterAll(() => db.$disconnect());

async function detail(id: string) {
  const student = await getStudentDetail(db, id, TODAY, NOW);
  if (!student) throw new Error(`No ${id}`);
  const fact = (field: string) => {
    const entry = student.facts.find((item) => item.field === field);
    if (!entry) throw new Error(`No ${field}`);
    return entry;
  };
  return { student, fact };
}

describe("student detail", () => {
  it("keeps both versions of a GPA that disagrees", async () => {
    const { student, fact } = await detail("mei-ling-zhao");
    const gpa = fact("GPA");
    expect(gpa.resolved.state).toBe("conflict");
    expect(gpa.records.map((record) => record.rawText)).toEqual([
      "3.52",
      "3.8",
    ]);
    expect(gpa.records.map((record) => record.sourceName)).toEqual([
      "official record",
      "intake form",
    ]);
    expect(student.schools).toEqual([
      {
        status: "CONSIDERING",
        label: "Considering",
        names: ["Stanford University", "University of Washington"],
      },
    ]);
    expect(student.sessions.upcoming).toHaveLength(1);
    expect(student.doneTasks.map((task) => task.title)).toEqual([
      "Send unofficial transcript",
    ]);
  });

  it("shows what is unknown for a student with little on file", async () => {
    const { student, fact } = await detail("nathaniel-brooks");
    expect(fact("GPA").resolved.state).toBe("unreadable");
    expect(fact("MCAT_SCORE").resolved.state).toBe("missing");
    expect(fact("CLINICAL_HOURS").resolved.state).toBe("missing");
    expect(student.pronouns).toBeNull();
    expect(student.schools).toEqual([]);
    expect(
      student.about.filter((field) => field.value).map((field) => field.label),
    ).toEqual(["Current status", "Where they want help"]);
  });

  it("asks about a session that was never logged", async () => {
    const { student } = await detail("arjun-kapoor");
    expect(student.sessions.needsLogging).toHaveLength(1);
    expect(student.sessions.upcoming).toHaveLength(1);
    expect(student.sessions.past).toHaveLength(1);
  });

  it("returns null for an unknown student", async () => {
    expect(await getStudentDetail(db, "nobody", TODAY, NOW)).toBeNull();
  });
});
