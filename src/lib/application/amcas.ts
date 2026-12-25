import type { ActivityKind } from "@/generated/prisma/enums";

/**
 * What AMCAS allows, in characters including spaces, from the 2027 guide:
 * https://students-residents.aamc.org/media/11616/download
 * The AAMC can change these each year. Change them here and the app follows.
 */
export const AMCAS = {
  personalEssay: 5300,
  activities: 15,
  activityDescription: 700,
  mostMeaningful: 3,
  mostMeaningfulReason: 1325,
} as const;

/**
 * The experience types by their official names, and in the same order, from
 * page 25 of the 2027 application workbook:
 * https://students-residents.aamc.org/media/13376/download
 */
export const EXPERIENCE_TYPES: Record<ActivityKind, string> = {
  ARTISTIC: "Artistic Endeavors",
  HEALTH_ADVOCACY: "Community Health Advocacy",
  VOLUNTEER_CLINICAL: "Community Service/Volunteer – Medical/Clinical",
  VOLUNTEER_OTHER: "Community Service/Volunteer – Not Medical/Clinical",
  CONFERENCE: "Conferences Attended",
  EXTRACURRICULAR: "Extracurricular Activities",
  HOBBY: "Hobbies",
  HONOR: "Honors/Awards/Recognition",
  ATHLETICS: "Intercollegiate Athletics",
  LEADERSHIP: "Leadership – Not Listed Elsewhere",
  MILITARY: "Military Service",
  OTHER: "Other",
  PAID_CLINICAL: "Paid Employment – Medical/Clinical",
  PAID_OTHER: "Paid Employment – Not Medical/Clinical",
  SHADOWING: "Physician Shadowing/Clinical Observation",
  PRESENTATION: "Presentations/Posters",
  PUBLICATION: "Publications",
  RESEARCH: "Research/Lab",
  TEACHING: "Teaching/Tutoring/Teaching Assistant",
};

/** These may be entered with no hours. Page 49 of the guide. */
export const mayHaveNoHours = (kind: ActivityKind) =>
  kind === "HONOR" || kind === "PUBLICATION";

/**
 * AMCAS doesn't take hours still to come for these, from page 2 of the 2027
 * Work and Activities guide:
 * https://students-residents.aamc.org/media/14376/download
 */
export const mayHaveHoursToCome = (kind: ActivityKind) =>
  !["HONOR", "CONFERENCE", "PUBLICATION", "PRESENTATION"].includes(kind);
