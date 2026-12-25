import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { nextDraft } from "@/lib/application/turns";
import type { SaveActivity, SaveEssay } from "@/lib/requests";
import {
  addActivity,
  addEssay,
  removeActivity,
  removeEssay,
  saveActivity,
  saveEssay,
  setStepDone,
} from "@/server/caseload/application-changes";
import { getCaseload } from "@/server/caseload/caseload";
import { readinessOf } from "@/server/caseload/readiness";
import { getStudentDetail } from "@/server/caseload/student-detail";
import { updateTask } from "@/server/caseload/task-changes";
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
  earlierDrafts: [],
  nextDue: null,
  reopen: null,
  ...changes,
});
const waiting = { status: "TO_REVIEW", receivedOn: TODAY } as const;
const activity = (changes: Partial<SaveActivity> = {}): SaveActivity => ({
  kind: "OTHER",
  title: "Choir",
  dates: "Sep 2025 to now",
  organization: "City choir",
  contact: "A. Lee, 555-0100",
  hours: 40,
  hoursToCome: null,
  description: "Sang.",
  isMostMeaningful: false,
  meaning: "",
  feedback: "",
  receivedOn: null,
  nextDue: null,
  reopen: null,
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

    await removeEssay(db, id, { reopen: [] });
    expect((await applicationOf("noor-rahimi")).essays).toEqual([]);
    await expect(removeEssay(db, id, { reopen: [] })).rejects.toMatchObject({
      status: 404,
    });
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
    await setStepDone(db, "noor-rahimi", { step, isDone: true, reopen: null });
    await setStepDone(db, "noor-rahimi", { step, isDone: true, reopen: null });
    expect(await letters()).toMatchObject({ state: "done" });
    await setStepDone(db, "noor-rahimi", { step, isDone: false, reopen: null });
    expect(await letters()).toMatchObject({ state: "unknown" });
    await expect(
      setStepDone(db, "nobody", { step, isDone: true, reopen: null }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("how far along everyone is", () => {
  it("says the same in the list as on the student's own page", async () => {
    const students = await db.student.findMany({ select: { id: true } });
    const ids = students.map(({ id }) => id);
    const short = await readinessOf(db, ids, TODAY);
    for (const id of ids) {
      const { needed } = await applicationOf(id);
      const ready = needed.filter(({ state }) => state === "done").length;
      if (!short[id]?.match(/^\d of \d parts ready$/)) continue;
      expect(short[id], id).toBe(`${ready} of ${needed.length} parts ready`);
    }
    expect(short["grace-oyelaran"]).toBe("1 of 4 parts ready");
    expect(short["hannah-lindqvist"]).toMatch(/^Sent, \d of \d essays ready$/);
  });
});

describe("work and tasks agree", () => {
  const openTasksOf = async (id: string) =>
    (await getStudentDetail(db, id, TODAY))?.openTasks.map(
      ({ title }) => title,
    );
  /** What the edit form sends back for an essay that's already there. */
  const current = async (id: string, title: string) => {
    const found = (await applicationOf(id)).essays.find(
      (entry) => entry.title === title,
    );
    if (!found) throw new Error(`No ${title}`);
    const { kind, maxLength, status, draft, feedback } = found;
    const { receivedOn, deadlineId, earlierDrafts, nextDue } = found;
    return {
      id: found.id,
      essay: essay({
        ...{ kind, title, maxLength, status, draft, feedback },
        ...{ receivedOn, deadlineId, earlierDrafts, nextDue },
      }),
    };
  };

  it("a new draft ticks off the task that asked for it", async () => {
    const { id, essay: before } = await current(
      "priya-raman",
      "Personal essay",
    );
    expect(await openTasksOf("priya-raman")).toContain(
      "Personal essay, draft 2",
    );
    const after = { ...before, ...waiting, draft: "The stairs." };
    const { finished } = await saveEssay(db, id, after, TODAY);
    expect(finished).toMatchObject([{ title: "Personal essay, draft 2" }]);
    expect(await openTasksOf("priya-raman")).toEqual(["Activities list"]);
  });

  it("feedback, and undoing it, leaves tasks alone", async () => {
    const { id, essay: before } = await current(
      "ruth-abramson",
      "Personal essay",
    );
    await db.task.create({
      data: {
        studentId: "ruth-abramson",
        kind: "PERSONAL_STATEMENT",
        title: "Third draft",
      },
    });
    const handedBack = { ...before, status: "DRAFTING", feedback: "Good" };
    for (const change of [handedBack as SaveEssay, before]) {
      expect(await saveEssay(db, id, change, TODAY)).toEqual({ finished: [] });
    }
  });

  it("waits until all of a school's essays are in", async () => {
    const deadlineId = "hannah-lindqvist-deadline-2";
    const early = essay({ deadlineId, draft: "Because.", ...waiting });
    // Another Creighton essay hasn't been written yet.
    expect(
      (await addEssay(db, "hannah-lindqvist", early, TODAY)).finished,
    ).toEqual([]);

    const why = "Rosalind Franklin: why this school";
    const { id, essay: before } = await current("hannah-lindqvist", why);
    const first = await saveEssay(
      db,
      id,
      { ...before, title: "Why us", ...waiting, draft: "Because of you." },
      TODAY,
    );
    // It answers its own task, and with the other one here the whole one too.
    expect(first.finished).toMatchObject([
      { title: `${why}, draft 2` },
      { title: "Rosalind Franklin essays" },
    ]);
    expect(await openTasksOf("hannah-lindqvist")).toEqual(["Creighton essays"]);
  });

  it("moving an essay to another deadline isn't a new draft", async () => {
    const student = "hannah-lindqvist";
    const why = "Rosalind Franklin: why this school";
    const { id, essay: before } = await current(student, why);
    // Late, which only matters when a new day is chosen.
    const { id: taskId } = await db.task.findFirstOrThrow({
      where: { essayId: id },
    });
    await updateTask(db, taskId, { dueOn: "2026-12-19" });
    const late = { ...before, nextDue: "2026-12-19" };
    for (const deadlineId of ["hannah-lindqvist-deadline-2", null]) {
      const { finished } = await saveEssay(
        db,
        id,
        { ...late, deadlineId },
        TODAY,
      );
      expect(finished).toEqual([]);
    }
    const tasks = await db.task.findMany({ where: { essayId: id } });
    expect(tasks).toMatchObject([
      { id: taskId, completedAt: null, deadlineId: null },
    ]);
  });

  it("an essay moved to its school can be the last one it waited for", async () => {
    const deadlineId = "hannah-lindqvist-deadline-1";
    const student = "hannah-lindqvist";
    const { essays } = await applicationOf(student);
    for (const old of essays.filter((entry) => entry.deadlineId === deadlineId))
      await removeEssay(db, old.id, { reopen: [] });
    const loose = essay({ draft: "Because.", ...waiting });
    const { id, finished } = await addEssay(db, student, loose, TODAY);
    expect(finished).toEqual([]);
    const moved = await saveEssay(db, id, { ...loose, deadlineId }, TODAY);
    expect(moved.finished).toMatchObject([
      { title: "Rosalind Franklin essays" },
    ]);
  });

  it("new feedback on a late draft moves its task, and adds no other", async () => {
    const { id, essay: before } = await current(
      "leila-haddad",
      "Personal essay",
    );
    const owed = await openTasksOf("leila-haddad");
    const after = { ...before, feedback: "Warmer.", nextDue: "2026-12-29" };
    await saveEssay(db, id, after, TODAY);
    expect(await openTasksOf("leila-haddad")).toEqual(owed);

    const second = { ...nextDraft(after), ...waiting, draft: "The night." };
    const { finished } = await saveEssay(
      db,
      id,
      { ...second, reopen: null },
      TODAY,
    );
    expect(finished).toMatchObject([{ title: "Personal essay, draft 2" }]);
    expect(await openTasksOf("leila-haddad")).toEqual([
      "Ask three letter writers",
    ]);
  });

  it("marking a part ready ticks off what was owed for it", async () => {
    const step = "LETTERS" as const;
    const { finished } = await setStepDone(db, "ruth-abramson", {
      step,
      isDone: true,
      reopen: null,
    });
    expect(finished).toMatchObject([
      { title: "Two new letter writers confirmed" },
    ]);
    expect(await openTasksOf("ruth-abramson")).toEqual([]);
  });

  it("keeps earlier drafts, and puts them all back on undo", async () => {
    const { id, essay: before } = await current(
      "olivia-ferreira",
      "Personal essay",
    );
    expect(before.earlierDrafts.map(({ number }) => number)).toEqual([1, 2]);
    const next = { number: 3, draft: before.draft, feedback: "Send it" };
    await saveEssay(
      db,
      id,
      { ...before, earlierDrafts: [...before.earlierDrafts, next] },
      TODAY,
    );
    const saved = await current("olivia-ferreira", "Personal essay");
    expect(saved.essay.earlierDrafts[2]).toEqual(next);
    await saveEssay(db, id, before, TODAY);
    expect(await current("olivia-ferreira", "Personal essay")).toEqual({
      id,
      essay: before,
    });
  });
});

describe("a next draft with a date", () => {
  const id = "priya-raman-personal-essay";
  const asked = () =>
    db.task.findMany({
      where: { essayId: id },
      select: { title: true, dueOn: true, completedAt: true },
      orderBy: { title: "asc" },
    });
  const saved = async () => {
    const { essays } = await applicationOf("priya-raman");
    const { nextDue, draft, feedback, earlierDrafts } = essays[0]!;
    return essay({
      ...{ kind: "PERSONAL", nextDue, draft, feedback, earlierDrafts },
    });
  };

  it("keeps one task for it, that moves and goes with the date", async () => {
    const outline = await saved();
    await saveEssay(db, id, { ...outline, nextDue: "2027-01-05" }, TODAY);
    await saveEssay(db, id, { ...outline, nextDue: "2027-01-08" }, TODAY);
    expect(await asked()).toEqual([
      {
        title: "Personal essay, draft 2",
        dueOn: new Date("2027-01-08"),
        completedAt: null,
      },
    ]);
    expect((await saved()).nextDue).toBe("2027-01-08");

    await saveEssay(db, id, { ...outline, nextDue: null }, TODAY);
    expect(await asked()).toEqual([]);
  });

  it("keeps the essay's name when that changes", async () => {
    const why = essay({ draft: "Because.", nextDue: "2027-01-05" });
    const { id: school } = await addEssay(db, "noor-rahimi", why, TODAY);
    await saveEssay(db, school, { ...why, title: "Duke: why now" }, TODAY);
    const tasks = await db.task.findMany({ where: { essayId: school } });
    expect(tasks).toMatchObject([{ title: "Duke: why now, draft 2" }]);
  });

  it("ticks it off when the draft comes in, answered or not", async () => {
    const first = { ...(await saved()), nextDue: "2027-01-05" };
    await saveEssay(db, id, first, TODAY);
    const second = {
      ...nextDraft(first),
      status: "DRAFTING",
      draft: "The stairs.",
      feedback: "Closer.",
      nextDue: "2027-01-12",
      reopen: null,
    } as const;
    const { finished } = await saveEssay(db, id, second, TODAY);
    // Only the task about this draft. The older one asks for something else.
    expect(finished).toMatchObject([{ title: "Personal essay, draft 2" }]);
    const open = (await asked()).filter((entry) => !entry.completedAt);
    expect(open).toMatchObject([{ title: "Personal essay, draft 3" }]);

    // Undo brings back the first request, and takes away the second.
    const reopen = finished.map((entry) => entry.id);
    await saveEssay(db, id, { ...first, reopen }, TODAY);
    expect(await asked()).toMatchObject([
      { title: "Personal essay, draft 2", completedAt: null },
    ]);
    expect((await saved()).nextDue).toBe("2027-01-05");
  });

  it("only takes a day that can still come, unless it was there", async () => {
    const outline = await saved();
    for (const nextDue of ["2026-12-21", "2027-12-23"]) {
      await expect(
        saveEssay(db, id, { ...outline, nextDue }, TODAY),
      ).rejects.toMatchObject({ status: 400 });
    }
    const nextDue = "2026-12-22";
    await saveEssay(db, id, { ...outline, nextDue }, TODAY);
    // Two days later it's late, and the feedback can still be changed.
    const more = { ...outline, nextDue, feedback: "And shorter." };
    await saveEssay(db, id, more, "2026-12-24");
    expect(await asked()).toHaveLength(1);
  });

  it("isn't asked for while the counselor has the draft", async () => {
    const outline = { ...(await saved()), nextDue: "2027-01-05" };
    await saveEssay(db, id, { ...outline, ...waiting }, TODAY);
    expect(await asked()).toEqual([]);
  });

  it("goes with its essay, and comes back with it", async () => {
    const outline = { ...(await saved()), nextDue: "2027-01-05" };
    await saveEssay(db, id, outline, TODAY);
    await removeEssay(db, id, { reopen: [] });
    const open = async () =>
      (
        await db.task.findMany({
          where: { studentId: "priya-raman", completedAt: null },
        })
      ).map(({ title }) => title);
    expect(await open()).not.toContain("Personal essay, draft 2");

    const back = { ...outline, reopen: [] };
    const { finished } = await addEssay(db, "priya-raman", back, TODAY);
    expect(finished).toEqual([]);
    // Bringing it back isn't news, so the next draft is still owed.
    expect(await open()).toContain("Personal essay, draft 2");
  });

  it("undoing a new essay reopens what it ticked off", async () => {
    const draft = essay({ kind: "PERSONAL", draft: "Sirens.", ...waiting });
    const added = await addEssay(db, "noor-rahimi", draft, TODAY);
    expect(added.finished).toMatchObject([
      { title: "Personal statement, first draft" },
    ]);
    const reopen = added.finished.map((entry) => entry.id);
    await removeEssay(db, added.id, { reopen });
    const student = await getStudentDetail(db, "noor-rahimi", TODAY);
    expect(student?.openTasks.map(({ title }) => title)).toContain(
      "Personal statement, first draft",
    );
  });

  it("can't reopen another student's tasks", async () => {
    const done = await db.task.findFirstOrThrow({
      where: { studentId: "olivia-ferreira", completedAt: { not: null } },
    });
    const change = { ...(await saved()), reopen: [done.id] };
    await saveEssay(db, id, change, TODAY);
    const after = await db.task.findUnique({ where: { id: done.id } });
    expect(after?.completedAt).toEqual(done.completedAt);
  });
});

describe("two saves at once", () => {
  it("both count, and limits still hold", async () => {
    await Promise.all(
      (["LETTERS", "TRANSCRIPT", "SCHOOL_LIST"] as const).map((step) =>
        setStepDone(db, "noor-rahimi", { step, isDone: true, reopen: null }),
      ),
    );
    const { stepsDone } = await db.student.findUniqueOrThrow({
      where: { id: "noor-rahimi" },
    });
    expect(stepsDone).toHaveLength(3);

    const adding = Array.from({ length: 6 }, () =>
      addActivity(
        db,
        "noor-rahimi",
        activity({ isMostMeaningful: true, meaning: "Joy." }),
        TODAY,
      ),
    );
    const results = await Promise.allSettled(adding);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(
      3,
    );
  });
});

describe("activities", () => {
  it("go back and forth like drafts, and show up on This week", async () => {
    const came = activity({ receivedOn: TODAY });
    const { id } = await addActivity(db, "noor-rahimi", came, TODAY);
    const entry = async () => {
      const caseload = await getCaseload(db, TODAY);
      return caseload.find((student) => student.id === "noor-rahimi");
    };
    expect(await entry()).toMatchObject({ draftsToRead: 1 });
    expect((await applicationOf("noor-rahimi")).needed[1]?.detail).toBe(
      "1 of 1 for you to read",
    );

    const answered = activity({ feedback: "Where?", nextDue: "2026-12-29" });
    await saveActivity(db, id, answered, TODAY);
    expect(await entry()).toMatchObject({ draftsToRead: 0 });
    expect((await entry())?.openTasks.map(({ title }) => title)).toContain(
      "Choir, next version",
    );

    const better = { ...came, description: "Sang in Rome." };
    const { finished } = await saveActivity(db, id, better, TODAY);
    expect(finished).toMatchObject([{ title: "Choir, next version" }]);
    const reopen = finished.map((task) => task.id);
    await saveActivity(db, id, { ...answered, reopen }, TODAY);
    expect((await applicationOf("noor-rahimi")).activities).toMatchObject([
      { isWaiting: false, nextDue: "2026-12-29", feedback: "Where?" },
    ]);

    await removeActivity(db, id);
    expect((await entry())?.openTasks.map(({ title }) => title)).toEqual([
      "Personal statement, first draft",
    ]);
  });

  it("can't be waiting without words, or since tomorrow", async () => {
    for (const change of [
      { description: "", receivedOn: TODAY },
      { receivedOn: "2026-12-23" },
    ]) {
      await expect(
        addActivity(db, "noor-rahimi", activity(change), TODAY),
      ).rejects.toMatchObject({ status: 400 });
    }
  });

  it("stops at 15, and at 3 most meaningful", async () => {
    const meaningful = activity({ isMostMeaningful: true, meaning: "Joy." });
    for (let n = 0; n < 3; n++)
      await addActivity(db, "noor-rahimi", meaningful, TODAY);
    await expect(
      addActivity(db, "noor-rahimi", meaningful, TODAY),
    ).rejects.toMatchObject({ status: 400 });

    const { id } = await addActivity(db, "noor-rahimi", activity(), TODAY);
    await expect(saveActivity(db, id, meaningful, TODAY)).rejects.toMatchObject(
      {
        status: 400,
      },
    );

    for (let n = 4; n < 15; n++)
      await addActivity(db, "noor-rahimi", activity(), TODAY);
    await expect(
      addActivity(db, "noor-rahimi", activity(), TODAY),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("saving a most meaningful one again doesn't count it twice", async () => {
    const meaningful = activity({ isMostMeaningful: true, meaning: "Joy." });
    const ids = [];
    for (let n = 0; n < 3; n++) {
      ids.push((await addActivity(db, "noor-rahimi", meaningful, TODAY)).id);
    }
    await expect(
      saveActivity(db, ids[0]!, { ...meaningful, hours: 41 }, TODAY),
    ).resolves.toEqual({ finished: [] });
  });

  it("answers clearly when the student is gone", async () => {
    await expect(
      addActivity(db, "nobody", activity(), TODAY),
    ).rejects.toMatchObject({
      status: 404,
    });
    await expect(addEssay(db, "nobody", essay(), TODAY)).rejects.toMatchObject({
      status: 404,
    });
  });
});
