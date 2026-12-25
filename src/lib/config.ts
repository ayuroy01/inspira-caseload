/** The counselor's time zone. Decides what "today" and "overdue" mean. */
export const COUNSELOR_TIME_ZONE = "America/New_York";

/** How far ahead anything can be planned. */
export const MAX_DAYS_AHEAD = 365;

export const MAX_NOTE_LENGTH = 1000;
export const MAX_TASK_LENGTH = 120;
export const MAX_FEEDBACK_LENGTH = 2000;
/** Longer than any limit, so a draft that needs cutting can still be saved. */
export const MAX_DRAFT_LENGTH = 10_000;
export const MAX_ACTIVITY_LENGTH = 3000;
/** For one line about an activity, such as its dates or a contact. */
export const MAX_LINE_LENGTH = 200;
/** Older drafts than these are let go when a new one comes in. */
export const MAX_EARLIER_DRAFTS = 5;
