import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SaveActivity, SaveEssay } from "@/lib/requests";
import {
  addActivity,
  addEssay,
  removeEssay,
  saveActivity,
  saveEssay,
} from "@/server/caseload/application";
import { getStudentDetail } from "@/server/caseload/student-detail";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const db = getDb();
const TODAY = "2026-12-22";

beforeEach(() => resetDemoData(db, TODAY));
afterAll(() => db.$disconnect());

const applicationOf = async (id: string) => {
  const student = await getStudentDetail(db, id, TODAY);
  if (!student) throw new Error(`No ${id}`);
  return student.application;
};
const essay = (changes: Partial<SaveEssay> = {}): SaveEssay => ({
  kind: "SCHOOL",
  title: "Duke: why us",
  maxLength: 20,
  status: "DRAFTING",
  draft: "",
  feedback: "",
  ...changes,
});
const activity = (changes: Partial<SaveActivity> = {}): SaveActivity => ({
  title: "Choir",
  hours: 40,
  description: "Sang.",
  isMostMeaningful: false,
  meaning: "",
  ...changes,
});

describe("essays", () => {
  it("adds, changes and removes one", async () => {
    const { id } = await addEssay(db, "ruth-abramson", essay());
    await saveEssay(db, id, essay({ draft: "Because.", status: "TO_REVIEW" }));
    const { essays, toReadCount } = await applicationOf("ruth-abramson");
    expect(essays).toMatchObject([{ id, draft: "Because." }]);
    expect(toReadCount).toBe(1);

    await removeEssay(db, id);
    expect((await applicationOf("ruth-abramson")).essays).toEqual([]);
    await expect(removeEssay(db, id)).rejects.toMatchObject({ status: 404 });
  });

  it("won't call an essay final when it's empty or too long", async () => {
    for (const draft of ["", "a".repeat(21)]) {
      await expect(
        addEssay(db, "ruth-abramson", essay({ status: "FINAL", draft })),
      ).rejects.toMatchObject({ status: 400 });
    }
  });

  it("keeps one personal essay, with the limit AMCAS sets", async () => {
    const personal = essay({ kind: "PERSONAL", maxLength: null });
    await addEssay(db, "ruth-abramson", personal);
    expect((await applicationOf("ruth-abramson")).essays[0]).toMatchObject({
      title: "Personal essay",
      maxLength: 5300,
    });
    await expect(addEssay(db, "ruth-abramson", personal)).rejects.toMatchObject(
      { status: 400 },
    );
  });
});

describe("activities", () => {
  it("stops at 15, and at 3 most meaningful", async () => {
    const meaningful = activity({ isMostMeaningful: true, meaning: "Joy." });
    for (let n = 0; n < 3; n++)
      await addActivity(db, "noor-rahimi", meaningful);
    await expect(
      addActivity(db, "noor-rahimi", meaningful),
    ).rejects.toMatchObject({ status: 400 });

    const { id } = await addActivity(db, "noor-rahimi", activity());
    await expect(saveActivity(db, id, meaningful)).rejects.toMatchObject({
      status: 400,
    });

    for (let n = 4; n < 15; n++)
      await addActivity(db, "noor-rahimi", activity());
    await expect(
      addActivity(db, "noor-rahimi", activity()),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("saving a most meaningful one again doesn't count it twice", async () => {
    const meaningful = activity({ isMostMeaningful: true, meaning: "Joy." });
    const ids = [];
    for (let n = 0; n < 3; n++) {
      ids.push((await addActivity(db, "noor-rahimi", meaningful)).id);
    }
    await expect(
      saveActivity(db, ids[0]!, { ...meaningful, hours: 41 }),
    ).resolves.toBeUndefined();
  });

  it("answers clearly when the student is gone", async () => {
    await expect(addActivity(db, "nobody", activity())).rejects.toMatchObject({
      status: 404,
    });
    await expect(addEssay(db, "nobody", essay())).rejects.toMatchObject({
      status: 404,
    });
  });
});
