/** The counselor's time zone. Decides what "today" and "overdue" mean. */
export const COUNSELOR_TIME_ZONE = "America/New_York";

export const MAX_NOTE_LENGTH = 1000;
export const MAX_TASK_LENGTH = 120;
export const MAX_FEEDBACK_LENGTH = 2000;
/** Longer than any limit, so a draft that needs cutting can still be saved. */
export const MAX_DRAFT_LENGTH = 10_000;
export const MAX_ACTIVITY_LENGTH = 3000;
/** Older drafts than these are let go when a new one comes in. */
export const MAX_EARLIER_DRAFTS = 5;
