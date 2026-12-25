import { describe, expect, it } from "vitest";
import type { ListStudents } from "@/lib/requests";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { listStudents } from "@/server/caseload/list-students";

function entry(
  name: string,
  changes: Partial<CaseloadEntry> = {},
): CaseloadEntry {
  return {
    id: name,
    name,
    firstName: name,
    officialName: null,
    stage: "WRITING",
    stageLabel: "Writing the application",
    cycleYear: 2028,
    group: "on-track",
    flags: [],
    movedUpBySeveral: false,
    mainReason: null,
    snoozedUntil: null,
    review: null,
    isReviewed: false,
    lastSession: "",
    lastSessionDay: null,
    nextSession: null,
    nextDeadline: null,
    openTasks: [],
    draftsToRead: 0,
    readFirst: "essays",
    lastNote: null,
    lastReviewNote: null,
    ...changes,
  };
}

// Given in review order.
const CASELOAD = [
  entry("Zoë Hart", { lastSessionDay: "2026-12-01" }),
  entry("Ana Ruiz", { stage: "APPLIED", lastSessionDay: "2026-11-01" }),
  entry("Émile Roy"),
  entry("Ben Ito", { lastSessionDay: "2026-12-20" }),
];

function list(changes: Partial<ListStudents> = {}) {
  const result = listStudents(CASELOAD, {
    search: "",
    stage: "",
    sort: "attention",
    page: 1,
    pageSize: 20,
    ...changes,
  });
  return { ...result, students: result.students.map(({ name }) => name) };
}

describe("listStudents", () => {
  it("searches names ignoring case and accents", () => {
    expect(list({ search: "ZOE" }).students).toEqual(["Zoë Hart"]);
    expect(list({ search: "emile" }).students).toEqual(["Émile Roy"]);
    expect(list({ search: "Zoë" }).students).toEqual(["Zoë Hart"]);
    expect(list({ search: "nobody" })).toEqual({
      students: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it("finds a name typed on a phone, or the one on record", () => {
    const names = [
      entry("Sinead O'Brien"),
      entry("Liv Berg", { officialName: "Olivia Berg" }),
    ];
    const find = (search: string) =>
      listStudents(names, {
        ...{ search, stage: "", sort: "attention", page: 1, pageSize: 20 },
      }).students.map(({ name }) => name);
    expect(find("o’brien")).toEqual(["Sinead O'Brien"]);
    expect(find("olivia")).toEqual(["Liv Berg"]);
  });

  it("filters by a real stage and ignores an unknown one", () => {
    expect(list({ stage: "APPLIED" }).students).toEqual(["Ana Ruiz"]);
    expect(list({ stage: "NONSENSE" }).total).toBe(4);
    expect(list({ stage: "toString" }).total).toBe(4);
  });

  it("keeps the given order for attention", () => {
    expect(list().students).toEqual([
      "Zoë Hart",
      "Ana Ruiz",
      "Émile Roy",
      "Ben Ito",
    ]);
  });

  it("sorts by name", () => {
    expect(list({ sort: "name" }).students).toEqual([
      "Ana Ruiz",
      "Ben Ito",
      "Émile Roy",
      "Zoë Hart",
    ]);
  });

  it("sorts the longest quiet first, never met before that", () => {
    expect(list({ sort: "quiet" }).students).toEqual([
      "Émile Roy",
      "Ana Ruiz",
      "Zoë Hart",
      "Ben Ito",
    ]);
  });

  it("does not reorder what it was given", () => {
    list({ sort: "name" });
    expect(CASELOAD[0]?.name).toBe("Zoë Hart");
  });

  it("pages, and shows the last page when asked for one past the end", () => {
    expect(list({ pageSize: 3 })).toMatchObject({
      total: 4,
      page: 1,
      pageCount: 2,
    });
    const last = { students: ["Ben Ito"], total: 4, page: 2, pageCount: 2 };
    expect(list({ pageSize: 3, page: 2 })).toEqual(last);
    expect(list({ pageSize: 3, page: 9 })).toEqual(last);
    expect(list({ pageSize: 4 }).pageCount).toBe(1);
  });
});
