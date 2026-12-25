import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SaveActivity, SaveEssay } from "@/lib/requests";
import {
  addActivity,
  addEssay,
  removeEssay,
  saveActivity,
  saveEssay,
  setStepDone,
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
  receivedOn: null,
  deadlineId: null,
  ...changes,
});
const waiting = { status: "TO_REVIEW", receivedOn: TODAY } as const;
const activity = (changes: Partial<SaveActivity> = {}): SaveActivity => ({
  kind: "OTHER",
  title: "Choir",
  hours: 40,
  description: "Sang.",
  isMostMeaningful: false,
  meaning: "",
  feedback: "",
  ...changes,
});

describe("essays", () => {
  it("adds, changes and removes one", async () => {
    const { id } = await addEssay(db, "noor-rahimi", essay(), TODAY);
    const changed = essay({ draft: "Because.", ...waiting });
    await saveEssay(db, id, changed, TODAY);
    const { essays, toReadCount } = await applicationOf("noor-rahimi");
    expect(essays).toMatchObject([
      { id, draft: "Because.", arrivedLabel: "Arrived today" },
    ]);
    expect(toReadCount).toBe(1);

    await removeEssay(db, id);
    expect((await applicationOf("noor-rahimi")).essays).toEqual([]);
    await expect(removeEssay(db, id)).rejects.toMatchObject({ status: 404 });
  });

  it("won't call an essay final when it's empty or too long", async () => {
    for (const draft of ["", "a".repeat(21)]) {
      const final = essay({ status: "FINAL", draft });
      await expect(
        addEssay(db, "noor-rahimi", final, TODAY),
      ).rejects.toMatchObject({ status: 400 });
    }
  });

  it("keeps one personal essay, with the limit AMCAS sets", async () => {
    const personal = essay({ kind: "PERSONAL", maxLength: null });
    await addEssay(db, "noor-rahimi", personal, TODAY);
    expect((await applicationOf("noor-rahimi")).essays[0]).toMatchObject({
      title: "Personal essay",
      maxLength: 5300,
    });
    await expect(
      addEssay(db, "noor-rahimi", personal, TODAY),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("needs to know since when a draft is waiting, and forgets it after", async () => {
    const draft = "Because.";
    for (const receivedOn of [null, "2026-12-23"]) {
      await expect(
        addEssay(
          db,
          "noor-rahimi",
          essay({ draft, status: "TO_REVIEW", receivedOn }),
          TODAY,
        ),
      ).rejects.toMatchObject({ status: 400 });
    }
    const { id } = await addEssay(
      db,
      "noor-rahimi",
      essay({ draft, status: "DRAFTING", receivedOn: TODAY }),
      TODAY,
    );
    const { essays } = await applicationOf("noor-rahimi");
    expect(essays).toMatchObject([{ id, receivedOn: null }]);
  });

  it("only takes this student's own deadlines", async () => {
    const hannah = await applicationOf("hannah-lindqvist");
    const deadlineId = hannah.deadlines[0]!.id;
    await expect(
      addEssay(db, "noor-rahimi", essay({ deadlineId }), TODAY),
    ).rejects.toMatchObject({ status: 400 });
    const { id } = await addEssay(db, "noor-rahimi", essay(), TODAY);
    await expect(
      saveEssay(db, id, essay({ deadlineId }), TODAY),
    ).rejects.toMatchObject({ status: 400 });

    await addEssay(db, "hannah-lindqvist", essay({ deadlineId }), TODAY);
    const { essays } = await applicationOf("hannah-lindqvist");
    expect(essays.find(({ title }) => title === "Duke: why us")).toMatchObject({
      dueLabel: "Due Dec 20, 2 days ago",
    });
  });
});

describe("parts only the counselor can judge", () => {
  it("marks one ready and takes it back", async () => {
    const letters = async () =>
      (await applicationOf("noor-rahimi")).canFollow[0];
    expect(await letters()).toMatchObject({ state: "unknown" });
    const step = "LETTERS" as const;
    // Twice, as a double click would.
    await setStepDone(db, "noor-rahimi", { step, isDone: true });
    await setStepDone(db, "noor-rahimi", { step, isDone: true });
    expect(await letters()).toMatchObject({ state: "done" });
    await setStepDone(db, "noor-rahimi", { step, isDone: false });
    expect(await letters()).toMatchObject({ state: "unknown" });
    await expect(
      setStepDone(db, "nobody", { step, isDone: true }),
    ).rejects.toMatchObject({ status: 404 });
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
    await expect(addEssay(db, "nobody", essay(), TODAY)).rejects.toMatchObject({
      status: 404,
    });
  });
});
