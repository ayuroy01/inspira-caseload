import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import {
  bookSession,
  cancelBooking,
  clearReview,
  saveReview,
  setFactConfirmed,
  updateSession,
} from "@/server/caseload/actions";
import { getCaseload } from "@/server/caseload/caseload";
import {
  addTask,
  removeTask,
  updateTask,
} from "@/server/caseload/task-changes";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const db = getDb();
const TODAY = "2026-12-22";
const NOW = new Date("2026-12-22T15:00:00Z");

beforeEach(() => resetDemoData(db, TODAY));
afterAll(() => db.$disconnect());

const find = async (id: string, today = TODAY) => {
  const entry = (await getCaseload(db, today, NOW)).find(
    (student) => student.id === id,
  );
  if (!entry) throw new Error(`No ${id}`);
  return entry;
};

describe("booking", () => {
  const practice = {
    kind: "INTERVIEW_PREP",
    day: "2026-12-23",
    time: "14:00",
  } as const;

  it("clears the interview flag, and cancelling brings it back", async () => {
    expect((await find("amara-okafor")).group).toBe("now");
    const { id } = await bookSession(db, "amara-okafor", practice, NOW);
    expect(await find("amara-okafor")).toMatchObject({
      group: "on-track",
      nextSession: "Practice interview, Wed, Dec 23, 2:00 PM",
    });
    await cancelBooking(db, id, NOW);
    expect((await find("amara-okafor")).group).toBe("now");
  });

  it("refuses the past, the far future and unknown students", async () => {
    const book = (id: string, day: string) =>
      bookSession(db, id, { ...practice, day }, NOW);
    await expect(book("amara-okafor", "2026-12-21")).rejects.toThrow("future");
    await expect(book("amara-okafor", "2028-01-10")).rejects.toThrow(
      "next year",
    );
    await expect(book("nobody", "2026-12-23")).rejects.toThrow("no longer");
  });

  it("stops at 200, past ones included", async () => {
    await db.session.createMany({
      data: Array.from({ length: 200 }, () => ({
        studentId: "amara-okafor",
        kind: "CHECK_IN" as const,
        startsAt: new Date("2026-12-01T15:00:00Z"),
      })),
    });
    await expect(
      bookSession(db, "amara-okafor", practice, NOW),
    ).rejects.toThrow("plenty of sessions");
  });

  it("never deletes a session that already happened", async () => {
    await expect(
      cancelBooking(db, "priya-raman-session-1", NOW),
    ).rejects.toThrow("no longer exists");
  });
});

describe("tasks", () => {
  it("can be added, with or without a date, and taken back", async () => {
    const add = (title: string, dueOn: string | null, id = "liam-osullivan") =>
      addTask(db, id, { title, dueOn }, TODAY);
    const { id } = await add("Send transcript", "2026-12-30");
    await add("Think about schools", null);
    expect((await find("liam-osullivan")).openTasks).toMatchObject([
      { title: "Send transcript", dueLabel: "Due Dec 30, in 8 days" },
      { title: "Think about schools", dueLabel: "No date agreed" },
    ]);
    await removeTask(db, id);
    expect((await find("liam-osullivan")).openTasks).toHaveLength(1);

    await expect(add("Late", "2026-12-21")).rejects.toThrow("later day");
    await expect(add("Far", "2028-01-10")).rejects.toThrow("next year");
    await expect(add("Lost", null, "nobody")).rejects.toThrow("no longer");
  });

  it("never deletes finished work", async () => {
    const task = (await find("ruth-abramson")).openTasks[0];
    if (!task) throw new Error("No task");
    await updateTask(db, task.id, { isDone: true }, NOW);
    await expect(removeTask(db, task.id)).rejects.toThrow("no longer exists");
  });

  it("shows the nearest open deadline for everyone", async () => {
    expect((await find("chloe-bennett")).nextDeadline?.when).toMatch(/^in /);
    expect((await find("elena-popescu")).nextDeadline?.when).toContain(
      "estimated",
    );
    expect((await find("caleb-thornton")).nextDeadline).toBeNull();
  });

  it("can be finished, reopened and moved", async () => {
    const late = (await find("grace-oyelaran")).openTasks[0];
    if (!late) throw new Error("No task");

    await updateTask(db, late.id, { isDone: true }, NOW);
    expect((await find("grace-oyelaran")).group).toBe("on-track");
    await updateTask(db, late.id, { isDone: false }, NOW);
    expect((await find("grace-oyelaran")).group).toBe("soon");
    await updateTask(db, late.id, { dueOn: "2027-01-08" }, NOW);
    expect((await find("grace-oyelaran")).group).toBe("on-track");
  });
});

describe("reviews", () => {
  it("counts for this week only, and can be undone", async () => {
    await saveReview(db, "priya-raman", { note: "Call her" }, TODAY);
    expect((await find("priya-raman")).review?.note).toBe("Call her");
    expect((await find("priya-raman", "2026-12-28")).review).toBeNull();

    await clearReview(db, "priya-raman", TODAY);
    expect((await find("priya-raman")).review).toBeNull();
  });

  it("snoozes until the day, unless something new is urgent", async () => {
    const until = addDays(TODAY, 7);
    await saveReview(db, "priya-raman", { snoozedUntil: until }, TODAY);
    expect((await find("priya-raman")).snoozedUntil).toBe(until);
    expect((await find("priya-raman", until)).snoozedUntil).toBeNull();

    await db.deadline.create({
      data: {
        studentId: "priya-raman",
        kind: "INTERVIEW",
        title: "Surprise interview",
        dueOn: new Date("2026-12-30"),
      },
    });
    expect((await find("priya-raman")).snoozedUntil).toBeNull();
  });

  it("puts a student back on the list when a snooze ends early", async () => {
    const until = addDays(TODAY, 7);
    const review = { note: "On holiday", snoozedUntil: until };
    await saveReview(db, "liam-osullivan", review, TODAY);
    expect((await find("liam-osullivan")).isReviewed).toBe(true);

    await db.deadline.create({
      data: {
        studentId: "liam-osullivan",
        kind: "INTERVIEW",
        title: "Surprise interview",
        dueOn: new Date("2026-12-30"),
      },
    });
    expect(await find("liam-osullivan")).toMatchObject({
      group: "now",
      snoozedUntil: null,
      isReviewed: false,
      review: { note: "On holiday" },
    });

    // Looking at them again counts, and the old snooze doesn't come back.
    await saveReview(db, "liam-osullivan", {}, TODAY);
    expect(await find("liam-osullivan")).toMatchObject({
      isReviewed: true,
      review: { note: "On holiday", snoozedUntil: null },
    });
  });

  it("keeps a running snooze when next week's note is added", async () => {
    const until = "2027-01-08";
    await saveReview(db, "priya-raman", { snoozedUntil: until }, TODAY);
    await saveReview(db, "priya-raman", { note: "Fine" }, "2026-12-29");
    expect((await find("priya-raman", "2026-12-29")).snoozedUntil).toBe(until);
  });
});

describe("settling facts", () => {
  it("ends the conflict, and picking another replaces the choice", async () => {
    const [form, transcript] = ["mei-ling-zhao-fact-1", "mei-ling-zhao-fact-2"];
    await setFactConfirmed(db, form ?? "", true, TODAY);
    expect((await find("mei-ling-zhao")).group).toBe("on-track");
    await setFactConfirmed(db, transcript ?? "", true, TODAY);
    expect(
      await db.fact.findMany({
        where: { studentId: "mei-ling-zhao", confirmedOn: { not: null } },
        select: { rawText: true },
      }),
    ).toEqual([{ rawText: "3.52" }]);
  });
});

describe("logging a session", () => {
  it("records what happened, but not before it starts", async () => {
    await updateSession(
      db,
      "arjun-kapoor-session-1",
      { status: "COMPLETED", notes: "Went fine" },
      NOW,
    );
    expect((await find("arjun-kapoor")).lastSessionDay).toBe("2026-12-18");
    await expect(
      updateSession(db, "arjun-kapoor-session-3", { status: "COMPLETED" }, NOW),
    ).rejects.toThrow("hasn't started");
  });
});
