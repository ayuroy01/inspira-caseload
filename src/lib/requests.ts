import { z } from "zod";
import { SessionKind } from "@/generated/prisma/enums";
import { MAX_NOTE_LENGTH, MAX_TASK_LENGTH } from "@/lib/config";
import { fromIsoDate, toIsoDate } from "@/lib/dates";

/** What each endpoint accepts. Anything else is turned away. */

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
  .refine((day) => {
    const date = fromIsoDate(day);
    return !Number.isNaN(date.getTime()) && toIsoDate(date) === day;
  }, "That date doesn't exist.");

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.");

const note = z
  .string()
  .trim()
  .max(MAX_NOTE_LENGTH, `Keep notes under ${MAX_NOTE_LENGTH} characters.`)
  .refine(
    (text) => !text.includes("\0"),
    "That note has a character we can't save.",
  );

export const bookSessionSchema = z.strictObject({
  kind: z.enum(SessionKind),
  day: isoDate,
  time,
});

export const updateSessionSchema = z.strictObject({
  status: z.enum(["COMPLETED", "NO_SHOW", "SCHEDULED"]),
  notes: note.nullish(),
});

export const addTaskSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1, "Say what the task is.")
    .max(MAX_TASK_LENGTH, `Keep it under ${MAX_TASK_LENGTH} characters.`)
    .refine(
      (text) => !text.includes("\0"),
      "That task has a character we can't save.",
    ),
  /** Null when no date is agreed yet. */
  dueOn: isoDate.nullable(),
});

export const updateTaskSchema = z
  .strictObject({
    isDone: z.boolean().optional(),
    dueOn: isoDate.nullable().optional(),
  })
  .refine(
    (task) => task.isDone !== undefined || task.dueOn !== undefined,
    "Nothing to change.",
  );

/** Left out means "leave as it is". Null means "clear it". */
export const saveReviewSchema = z.strictObject({
  note: note.nullable().optional(),
  snoozedUntil: isoDate.nullable().optional(),
});

export const updateDeadlineSchema = z.strictObject({ isDone: z.boolean() });

export const updateFactSchema = z.strictObject({ isConfirmed: z.boolean() });

export const listStudentsSchema = z.object({
  search: z.string().trim().max(100).default(""),
  stage: z.string().max(40).default(""),
  sort: z.enum(["attention", "name", "quiet"]).catch("attention"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(20),
});

export type BookSession = z.infer<typeof bookSessionSchema>;
export type UpdateSession = z.infer<typeof updateSessionSchema>;
export type AddTask = z.infer<typeof addTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
export type SaveReview = z.infer<typeof saveReviewSchema>;
export type ListStudents = z.infer<typeof listStudentsSchema>;
