import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { COUNSELOR_TIME_ZONE } from "@/lib/config";
import {
  addDays,
  fromIsoDate,
  mondayOf,
  toIsoDate,
  zonedDateTime,
  type IsoDate,
} from "@/lib/dates";
import { prioritize, urgentKeys } from "@/lib/priority/prioritize";
import type {
  AddTask,
  BookSession,
  SaveReview,
  UpdateSession,
  UpdateTask,
} from "@/lib/requests";
import { ApiError, notFound } from "@/server/api";
import { snapshotInclude, toSnapshot } from "./snapshot";

const MAX_DAYS_AHEAD = 365;
const MAX_UPCOMING_SESSIONS = 20;
const MAX_OPEN_TASKS = 30;

const invalid = (message: string) =>
  new ApiError(400, "invalid_input", message);

export async function bookSession(
  db: PrismaClient,
  studentId: string,
  { kind, day, time }: BookSession,
  now = new Date(),
) {
  const startsAt = zonedDateTime(day, time, COUNSELOR_TIME_ZONE);
  if (startsAt <= now) throw invalid("Choose a time in the future.");
  if (day > addDays(toIsoDate(now), MAX_DAYS_AHEAD)) {
    throw invalid("Choose a date within the next year.");
  }
  await requireStudent(db, studentId);
  const upcoming = await db.session.count({
    where: { studentId, status: "SCHEDULED", startsAt: { gt: now } },
  });
  if (upcoming >= MAX_UPCOMING_SESSIONS) {
    throw invalid("This student already has plenty of sessions booked.");
  }
  return db.session.create({
    data: { studentId, kind, startsAt },
    select: { id: true },
  });
}

/** Removes a booking. Sessions that already happened are history and stay. */
export async function cancelBooking(
  db: PrismaClient,
  sessionId: string,
  now = new Date(),
) {
  const { count } = await db.session.deleteMany({
    where: { id: sessionId, status: "SCHEDULED", startsAt: { gt: now } },
  });
  if (count === 0) throw notFound("booking");
}

/** Records what happened at a session whose time has come. */
export async function updateSession(
  db: PrismaClient,
  sessionId: string,
  { status, notes }: UpdateSession,
  now = new Date(),
) {
  const session = await db.session.findUnique({ where: { id: sessionId } });
  if (!session) throw notFound("session");
  if (session.startsAt > now) throw invalid("That session hasn't started yet.");
  await db.session.update({
    where: { id: sessionId },
    data: { status, notes: notes === undefined ? undefined : notes || null },
  });
}

export async function addTask(
  db: PrismaClient,
  studentId: string,
  { title, dueOn }: AddTask,
  today: IsoDate,
) {
  if (dueOn && dueOn < today) throw invalid("Choose today or a later day.");
  if (dueOn && dueOn > addDays(today, MAX_DAYS_AHEAD)) {
    throw invalid("Choose a date within the next year.");
  }
  await requireStudent(db, studentId);
  const open = await db.task.count({ where: { studentId, completedAt: null } });
  if (open >= MAX_OPEN_TASKS) {
    throw invalid("This student already has plenty of tasks.");
  }
  return db.task.create({
    data: {
      studentId,
      kind: "OTHER",
      title,
      dueOn: dueOn && fromIsoDate(dueOn),
    },
    select: { id: true },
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

export async function setDeadlineDone(
  db: PrismaClient,
  deadlineId: string,
  isDone: boolean,
  now = new Date(),
) {
  const { count } = await db.deadline.updateMany({
    where: { id: deadlineId },
    data: { completedAt: isDone ? now : null },
  });
  if (count === 0) throw notFound("deadline");
}

/** Marks the student reviewed for this week, with an optional note or snooze. */
export async function saveReview(
  db: PrismaClient,
  studentId: string,
  { note, snoozedUntil }: SaveReview,
  today: IsoDate,
) {
  if (snoozedUntil && snoozedUntil <= today) {
    throw invalid("Choose a day after today.");
  }
  if (snoozedUntil && snoozedUntil > addDays(today, MAX_DAYS_AHEAD)) {
    throw invalid("Choose a date within the next year.");
  }
  const row = await db.student.findUnique({
    where: { id: studentId },
    include: snapshotInclude,
  });
  if (!row) throw notFound("student");

  const { flags, group, isSnoozed } = prioritize(toSnapshot(row, today), today);
  const previous = row.reviews[0];
  const snooze =
    snoozedUntil === undefined
      ? {
          // Keeps a snooze that's still running. One that ended is over.
          snoozedUntil: isSnoozed ? previous?.snoozedUntil : null,
          seenFlags: isSnoozed ? previous?.seenFlags : [],
        }
      : {
          snoozedUntil: snoozedUntil && fromIsoDate(snoozedUntil),
          seenFlags: snoozedUntil ? urgentKeys(flags, group) : [],
        };
  const data = { note: note === "" ? null : note, ...snooze };
  const weekOf = fromIsoDate(mondayOf(today));

  await db.review.upsert({
    where: { studentId_weekOf: { studentId, weekOf } },
    create: { studentId, weekOf, ...data },
    update: data,
  });
}

/** Puts the student back on this week's list. */
export async function clearReview(
  db: PrismaClient,
  studentId: string,
  today: IsoDate,
) {
  await db.review.deleteMany({
    where: { studentId, weekOf: fromIsoDate(mondayOf(today)) },
  });
}

/** Settles which of several values is right. At most one per field. */
export async function setFactConfirmed(
  db: PrismaClient,
  factId: string,
  isConfirmed: boolean,
  today: IsoDate,
) {
  const fact = await db.fact.findUnique({ where: { id: factId } });
  if (!fact) throw notFound("detail");
  const { studentId, field } = fact;
  await db.$transaction([
    db.fact.updateMany({
      where: { studentId, field, confirmedOn: { not: null } },
      data: { confirmedOn: null },
    }),
    db.fact.update({
      where: { id: factId },
      data: { confirmedOn: isConfirmed ? fromIsoDate(today) : null },
    }),
  ]);
}

async function requireStudent(db: PrismaClient, id: string) {
  const found = await db.student.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!found) throw notFound("student");
}
