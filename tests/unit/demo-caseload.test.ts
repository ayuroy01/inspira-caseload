import { describe, expect, it } from "vitest";
import { toIsoDate } from "@/lib/dates";
import { resolveFact } from "@/lib/facts/resolve";
import type { FactRecord } from "@/lib/facts/types";
import { buildDemoCaseload } from "@/server/demo/caseload";

const TODAY = "2026-12-22";
const demo = buildDemoCaseload(TODAY);
const iso = (value: Date | string) => toIsoDate(new Date(value));

const factsOf = (studentId: string, field: string) =>
  demo.facts
    .filter((fact) => fact.studentId === studentId && fact.field === field)
    .map(
      (fact) =>
        ({
          ...fact,
          recordedOn: iso(fact.recordedOn),
          confirmedOn: fact.confirmedOn ? iso(fact.confirmedOn) : null,
        }) as FactRecord,
    );
const stateOf = (studentId: string, field: string) =>
  resolveFact(factsOf(studentId, field), TODAY).state;

describe("demo caseload", () => {
  it("has 36 different students", () => {
    expect(new Set(demo.students.map((student) => student.id)).size).toBe(36);
  });

  it("gives every row its own id", () => {
    for (const rows of Object.values(demo)) {
      expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    }
  });

  it("covers every stage", () => {
    expect(new Set(demo.students.map((student) => student.stage)).size).toBe(6);
  });

  it("includes each kind of mess on purpose", () => {
    expect(stateOf("mei-ling-zhao", "GPA")).toBe("conflict");
    expect(stateOf("dmitri-volkov", "CLINICAL_HOURS")).toBe("conflict");
    expect(stateOf("jordan-blake", "MCAT_DATE")).toBe("conflict");
    expect(stateOf("ethan-kowalczyk", "MCAT_DATE")).toBe("unreadable");
    expect(stateOf("nathaniel-brooks", "CLINICAL_HOURS")).toBe("missing");
    expect(stateOf("marcus-whitfield", "MCAT_SCORE")).toBe("unreadable");
    // Settled by the counselor, or close enough to agree.
    expect(stateOf("samuel-adeyemi", "MCAT_SCORE")).toBe("known");
    expect(stateOf("elena-popescu", "GPA")).toBe("known");
  });

  it("has every kind of detail for several students", () => {
    const answers = [
      "leadership",
      "awards",
      "employment",
      "goals",
      "values",
      "helpWanted",
    ] as const;
    for (const answer of answers) {
      const filled = demo.students.filter((student) => student[answer]);
      expect(filled.length, answer).toBeGreaterThanOrEqual(5);
    }
    const graduating = demo.facts.filter(
      ({ field }) => field === "GRADUATION_DATE",
    );
    expect(graduating.length).toBeGreaterThanOrEqual(10);
  });

  it("never logs the past in the future, or books a weekend", () => {
    for (const session of demo.sessions) {
      const start = new Date(session.startsAt);
      expect([0, 6]).not.toContain(start.getUTCDay());
      if (session.status && session.status !== "SCHEDULED") {
        expect(iso(start) < TODAY).toBe(true);
      }
    }
  });

  it("keeps interviews on weekdays", () => {
    for (const { kind, dueOn } of demo.deadlines) {
      if (kind === "INTERVIEW") {
        expect([0, 6]).not.toContain(new Date(dueOn).getUTCDay());
      }
    }
  });

  it("works from any starting day, including leap day and May 1", () => {
    for (const today of ["2027-01-01", "2027-05-01", "2028-02-29"]) {
      expect(buildDemoCaseload(today).students).toHaveLength(36);
    }
  });

  it("moves to the next application cycle in May", () => {
    const cycle = (today: string) =>
      buildDemoCaseload(today).students.find(
        (student) => student.id === "priya-raman",
      )?.cycleYear;
    expect(cycle("2026-12-22")).toBe(2028);
    expect(cycle("2027-04-30")).toBe(2028);
    expect(cycle("2027-05-01")).toBe(2029);
  });
});
