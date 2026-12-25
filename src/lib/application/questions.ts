import type { ActivityKind } from "@/generated/prisma/enums";

/**
 * What to ask a student so they can describe an activity well. Schools want to
 * see what the student did and learned, and that differs by type.
 */
const CLINICAL = [
  "What did you do yourself, and what did you only watch?",
  "Which patient do you still think about, and why?",
];
const RESEARCH = [
  "What was the question, in one plain sentence?",
  "Which part was yours, and what came of it?",
];
const SERVICE = [
  "Who did it help, and how do you know?",
  "What made you keep going back?",
];
const LEADERSHIP = [
  "What was different because you were in charge?",
  "What went wrong, and what did you do about it?",
];
const WORK = [
  "What did people trust you with?",
  "What did it teach you about working with others?",
];
const TEACHING = [
  "How many people did you teach, and how did they do?",
  "What did you change when something didn't get through?",
];
const PERSONAL = [
  "What did you do, and what did it take to keep it up?",
  "What did it change in you?",
];

export const ACTIVITY_QUESTIONS: Record<ActivityKind, string[]> = {
  ARTISTIC: PERSONAL,
  HEALTH_ADVOCACY: LEADERSHIP,
  VOLUNTEER_CLINICAL: [...SERVICE, ...CLINICAL.slice(1)],
  VOLUNTEER_OTHER: SERVICE,
  CONFERENCE: ["What did you bring back from it, and what did you do with it?"],
  EXTRACURRICULAR: PERSONAL,
  HOBBY: PERSONAL,
  HONOR: ["What was it for, and how many people get it?"],
  ATHLETICS: PERSONAL,
  LEADERSHIP,
  MILITARY: WORK,
  OTHER: PERSONAL,
  PAID_CLINICAL: CLINICAL,
  PAID_OTHER: WORK,
  SHADOWING: [
    "What did you see that surprised you?",
    "What did it tell you about the job itself?",
  ],
  PRESENTATION: RESEARCH,
  PUBLICATION: RESEARCH,
  RESEARCH,
  TEACHING,
};

/** What the 2027 AMCAS guide suggests writing about, on page 50. */
export const MOST_MEANINGFUL_HINT =
  "What changed in them, what difference they made, and how they grew.";
