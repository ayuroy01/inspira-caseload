import { z } from "zod";
import {
  ActivityKind,
  ApplicationStep,
  EssayKind,
  EssayStatus,
  SessionKind,
} from "@/generated/prisma/enums";
import {
  MAX_ACTIVITY_LENGTH,
  MAX_DRAFT_LENGTH,
  MAX_EARLIER_DRAFTS,
  MAX_FEEDBACK_LENGTH,
  MAX_LINE_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_TASK_LENGTH,
} from "@/lib/config";
import { fromIsoDate, toIsoDate } from "@/lib/dates";

/** What each endpoint accepts. Anything else is turned away. */

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
  // Typing "26" for the year gives the year 26.
  .refine((day) => day >= "2000" && day < "2100", "Check the year.")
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

const longText = (what: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep ${what} under ${max.toLocaleString("en-US")} characters.`)
    .refine(
      (text) => !text.includes("\0"),
      `There's a character in ${what} we can't save.`,
    );

const shortTitle = longText("the name", MAX_TASK_LENGTH).min(
  1,
  "Give it a name.",
);

const recordId = longText("the id", 100);

/** Tasks to put back on the list, by id. */
const taskIds = z.array(recordId).max(250);

/**
 * Null for a normal save, which may tick off tasks. An undo sends the ones
 * the save ticked off, so they come back together with the old text.
 */
const reopen = taskIds.nullable().default(null);

/** When the student should send the next version. Null asks for nothing. */
const nextDue = isoDate.nullable();

/** Essays and activities are saved whole, so undo can put back every part. */
const essaySchema = z.strictObject({
  kind: z.enum(EssayKind),
  title: shortTitle,
  /** Null when the school sets no limit. */
  maxLength: z
    .number()
    .int("Use a whole number.")
    .min(1, "A limit has to be at least 1 character.")
    .max(MAX_DRAFT_LENGTH, "That limit is too high.")
    .nullable(),
  status: z.enum(EssayStatus),
  draft: longText("the draft", MAX_DRAFT_LENGTH),
  feedback: longText("the feedback", MAX_FEEDBACK_LENGTH),
  /** When a draft that still has to be read arrived. */
  receivedOn: isoDate.nullable(),
  /** The deadline it's written for, if it has one. */
  deadlineId: recordId.nullable(),
  /** Oldest first, each with what the counselor said about it. */
  earlierDrafts: z
    .array(
      z.strictObject({
        number: z.number().int().min(1).max(1000),
        draft: longText("the draft", MAX_DRAFT_LENGTH),
        feedback: longText("the feedback", MAX_FEEDBACK_LENGTH),
      }),
    )
    .max(MAX_EARLIER_DRAFTS),
  nextDue,
});

export const saveEssaySchema = essaySchema.extend({ reopen });

/** Null when nobody has said yet. */
const hours = z
  .number()
  .int("Use whole hours.")
  .min(0, "Hours can't be below zero.")
  .max(50_000, "That's more hours than anyone has. Check the number.")
  .nullable();

const activitySchema = z.strictObject({
  kind: z.enum(ActivityKind),
  title: shortTitle,
  dates: longText("the dates", MAX_LINE_LENGTH),
  organization: longText("the organization", MAX_LINE_LENGTH),
  contact: longText("the contact", MAX_LINE_LENGTH),
  hours,
  hoursToCome: hours,
  description: longText("the description", MAX_ACTIVITY_LENGTH),
  isMostMeaningful: z.boolean(),
  meaning: longText("the reason", MAX_ACTIVITY_LENGTH),
  feedback: longText("the feedback", MAX_FEEDBACK_LENGTH),
  /** Set while it waits for the counselor to read it. */
  receivedOn: isoDate.nullable(),
  nextDue,
});

export const saveActivitySchema = activitySchema.extend({ reopen });

export const removeSchema = z.strictObject({ reopen: taskIds });

export const updateStepSchema = z.strictObject({
  step: z.enum(ApplicationStep),
  isDone: z.boolean(),
  reopen,
});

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
export type Essay = z.infer<typeof essaySchema>;
export type SaveEssay = z.infer<typeof saveEssaySchema>;
export type Remove = z.infer<typeof removeSchema>;
export type UpdateStep = z.infer<typeof updateStepSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type SaveActivity = z.infer<typeof saveActivitySchema>;
export type ListStudents = z.infer<typeof listStudentsSchema>;
