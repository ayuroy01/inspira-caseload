import type { ActivityKind } from "@/generated/prisma/enums";

/**
 * What to ask a student so they can describe an activity well. Schools want to
 * see what the student did and learned, and that differs by kind.
 */
export const ACTIVITY_QUESTIONS: Record<ActivityKind, string[]> = {
  CLINICAL: [
    "What did you do yourself, and what did you only watch?",
    "Which patient do you still think about, and why?",
  ],
  RESEARCH: [
    "What was the question, in one plain sentence?",
    "Which part was yours, and what came of it?",
  ],
  VOLUNTEERING: [
    "Who did it help, and how do you know?",
    "What made you keep going back?",
  ],
  LEADERSHIP: [
    "What was different because you were in charge?",
    "What went wrong, and what did you do about it?",
  ],
  WORK: [
    "What did people trust you with?",
    "What did it teach you about working with others?",
  ],
  AWARD: ["What was it for, and how many people get it?"],
  OTHER: [
    "What did you do, and who did it help?",
    "What did it change in you?",
  ],
};

/** The rest of an entry, from pages 49 and 50 of the 2027 AMCAS guide. */
export const ALSO_NEEDED =
  "Start and end dates, the organization and its city, and someone who can confirm it. Hours still to come are entered separately.";

/** What that guide suggests writing about, on page 50. */
export const MOST_MEANINGFUL_HINT =
  "What changed in them, what difference they made, and how they grew.";
