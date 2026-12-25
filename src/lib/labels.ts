import type {
  ActivityKind,
  ApplicantType,
  EssayStatus,
  SchoolStatus,
  SessionKind,
  Stage,
  TargetDegree,
} from "@/generated/prisma/enums";

/** Everyday words for every value the database stores as a code. */

export const STAGE_LABELS: Record<Stage, string> = {
  BUILDING_EXPERIENCE: "Building experience",
  MCAT_PREP: "Preparing for the MCAT",
  WRITING: "Writing the application",
  APPLIED: "Applied, waiting for interviews",
  INTERVIEWING: "Interviewing",
  AWAITING_DECISIONS: "Waiting for decisions",
};

export const SESSION_LABELS: Record<SessionKind, string> = {
  CHECK_IN: "Check-in",
  PLANNING: "Planning session",
  ESSAY_REVIEW: "Essay review",
  INTERVIEW_PREP: "Practice interview",
};

export const DEGREE_LABELS: Record<TargetDegree, string> = {
  MD: "MD",
  DO: "DO",
  MD_PHD: "MD/PhD",
};

export const APPLICANT_LABELS: Record<ApplicantType, string> = {
  FIRST_TIME: "First time applying",
  REAPPLICANT: "Reapplying",
};

export const SCHOOL_STATUS_LABELS: Record<SchoolStatus, string> = {
  ACCEPTED: "Accepted",
  INTERVIEW: "Interview",
  WAITLISTED: "Waitlisted",
  APPLIED: "Applied",
  CONSIDERING: "Considering",
  REJECTED: "Not accepted",
};

export const ACTIVITY_LABELS: Record<ActivityKind, string> = {
  CLINICAL: "Clinical",
  RESEARCH: "Research",
  VOLUNTEERING: "Volunteering",
  LEADERSHIP: "Leadership",
  WORK: "Work",
  AWARD: "Award",
  OTHER: "Something else",
};

export const ESSAY_STATUS_LABELS: Record<EssayStatus, string> = {
  DRAFTING: "With the student",
  TO_REVIEW: "Waiting for you to read",
  FINAL: "Final",
};
