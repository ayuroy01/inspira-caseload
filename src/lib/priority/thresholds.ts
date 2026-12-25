/**
 * Every number behind "who needs attention first", in one place.
 * Change a value here and the whole app follows.
 */
export const THRESHOLDS = {
  /** Unfinished work with a deadline this close needs the counselor now. */
  deadlineNowDays: 7,
  deadlineSoonDays: 21,

  /** A task this late is no longer a small slip. */
  taskNowAfterDaysLate: 7,

  /** Days a finished draft has waited for the counselor to read it. */
  draftWaitingSoonDays: 7,
  draftWaitingNowDays: 14,

  /** Time needed to fit in at least one practice interview. */
  interviewNowDays: 14,
  interviewSoonDays: 21,
  /** A practice interview this recent still counts. */
  practiceCountsForDays: 21,

  /** Days since the last session, with nothing booked. */
  quietNowDays: 42,
  quietSoonDays: 21,

  /** How long before applications open a missing MCAT plan matters. */
  mcatNowDays: 90,
  mcatSoonDays: 365,
  /** Scores come back about a month after the test. */
  mcatScoreExpectedAfterDays: 35,

  /** This many missing basics means we can't judge how a student is doing. */
  missingBasicsForUnclear: 2,

  /** This many smaller flags at once count as needing attention now. */
  smallFlagsThatAddUp: 3,
} as const;
