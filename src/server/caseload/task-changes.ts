import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { TaskKind } from "@/generated/prisma/enums";
import { MAX_DAYS_AHEAD } from "@/lib/config";
import { addDays, fromIsoDate, toIsoDate, type IsoDate } from "@/lib/dates";
import type { AddTask, UpdateTask } from "@/lib/requests";
import { notFound } from "@/server/api";
import { invalid, oneAtATime, type Tx } from "./one-at-a-time";

const MAX_OPEN_TASKS = 30;
/** Finished ones count too, or a list could grow without end. */
const MAX_TASKS = 200;

export type FinishedTask = { id: string; title: string };

export async function addTask(
  db: PrismaClient,
  studentId: string,
  { title, dueOn }: AddTask,
  today: IsoDate,
) {
  if (dueOn) requireComingYear(dueOn, today);
  return oneAtATime(db, studentId, async (tx) => {
    const open = await tx.task.count({
      where: { studentId, completedAt: null },
    });
    if (open >= MAX_OPEN_TASKS) {
      throw invalid("This student already has plenty of tasks.");
    }
    await requireRoomForTask(tx, studentId);
    return tx.task.create({
      data: {
        studentId,
        kind: "OTHER",
        title,
        dueOn: dueOn && fromIsoDate(dueOn),
      },
      select: { id: true },
    });
  });
}

/** Takes back an open task. Finished ones are history and stay. */
export async function removeTask(db: PrismaClient, taskId: string) {
  const { count } = await db.task.deleteMany({
    where: { id: taskId, completedAt: null },
  });
  if (count === 0) throw notFound("task");
}

export async function updateTask(
  db: PrismaClient,
  taskId: string,
  { isDone, dueOn }: UpdateTask,
  now = new Date(),
) {
  const { count } = await db.task.updateMany({
    where: { id: taskId },
    data: {
      completedAt: isDone === undefined ? undefined : isDone ? now : null,
      dueOn: dueOn ? fromIsoDate(dueOn) : dueOn,
    },
  });
  if (count === 0) throw notFound("task");
}

/** Ticks off open tasks, soonest first, and says which ones. */
export async function finishTasks(
  tx: Tx,
  about: Prisma.TaskWhereInput & { studentId: string },
  take?: number,
): Promise<FinishedTask[]> {
  const open = await tx.task.findMany({
    where: { ...about, completedAt: null },
    orderBy: [{ dueOn: "asc" }, { id: "asc" }],
    take,
    select: { id: true, title: true },
  });
  await tx.task.updateMany({
    where: { id: { in: open.map(({ id }) => id) } },
    data: { completedAt: new Date() },
  });
  return open;
}

/** Puts tasks back on the list that a change being undone had ticked off. */
export async function reopenTasks(tx: Tx, studentId: string, ids: string[]) {
  await tx.task.updateMany({
    where: { id: { in: ids }, studentId },
    data: { completedAt: null },
  });
}

/** The essay or activity a task asks the next version of. */
export type About =
  | { essayId: string; activityId?: never }
  | { activityId: string; essayId?: never };

/**
 * Keeps one open task for the next version of an essay or activity: adds it,
 * moves it, or takes it away when nothing is due any more.
 */
export async function askForNext(
  tx: Tx,
  about: About,
  task: {
    studentId: string;
    kind: TaskKind;
    title: string;
    deadlineId: string | null;
  },
  nextDue: IsoDate | null,
  /** Null while undoing, which may bring back a day that has passed. */
  today: IsoDate | null,
) {
  const open = { ...about, studentId: task.studentId, completedAt: null };
  if (nextDue === null) {
    // One without a day was changed by hand, so it's left alone.
    await tx.task.deleteMany({ where: { ...open, dueOn: { not: null } } });
    return;
  }
  const existing = await tx.task.findFirst({ where: open });
  // A day that has passed can stay as it was, but not be chosen.
  const isSameDay = existing?.dueOn && toIsoDate(existing.dueOn) === nextDue;
  if (today && !isSameDay) requireComingYear(nextDue, today);
  const dueOn = fromIsoDate(nextDue);
  if (existing) {
    // The essay may have a new name or deadline as well.
    await tx.task.update({
      where: { id: existing.id },
      data: { ...task, dueOn },
    });
    return;
  }
  await requireRoomForTask(tx, task.studentId);
  await tx.task.create({ data: { ...task, ...about, dueOn } });
}

/** Takes away the open task for something that's being removed. */
export const stopAsking = (tx: Tx, about: About) =>
  tx.task.deleteMany({
    where: { ...about, completedAt: null, dueOn: { not: null } },
  });

async function requireRoomForTask(tx: Tx, studentId: string) {
  if ((await tx.task.count({ where: { studentId } })) >= MAX_TASKS) {
    throw invalid("This student already has plenty of tasks.");
  }
}

function requireComingYear(day: IsoDate, today: IsoDate) {
  if (day < today) throw invalid("Choose today or a later day.");
  if (day > addDays(today, MAX_DAYS_AHEAD)) {
    throw invalid("Choose a date within the next year.");
  }
}
