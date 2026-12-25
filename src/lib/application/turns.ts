import type { EssayStatus } from "@/generated/prisma/enums";
import { MAX_EARLIER_DRAFTS } from "@/lib/config";
import { addDays, type IsoDate } from "@/lib/dates";
import type { Activity, Essay } from "@/lib/requests";

/**
 * Whose turn it is. A draft goes from the student to the counselor and back,
 * until the counselor calls it final.
 */

/** Works out where an essay stands from what was just typed. */
export function statusAfter(
  before: Pick<Essay, "status" | "draft" | "feedback">,
  now: Pick<Essay, "draft" | "feedback">,
): EssayStatus {
  if (before.status === "FINAL") return "FINAL";
  const cameIn = !before.draft && now.draft.trim() !== "";
  if (!cameIn && before.status !== "TO_REVIEW") return before.status;
  return hasNewFeedback(before, now) ? "DRAFTING" : "TO_REVIEW";
}

/** The same for an activity, which only has "waiting" and "not waiting". */
export function isWaitingAfter(
  before: Pick<Activity, "receivedOn" | "description" | "feedback">,
  now: Pick<Activity, "description" | "feedback">,
): boolean {
  if (hasNewFeedback(before, now)) return false;
  // New words where there were none, or after feedback, came from the student.
  const isAnswer = !before.description || before.feedback !== "";
  const cameIn =
    isAnswer &&
    now.description.trim() !== "" &&
    now.description.trim() !== before.description;
  return cameIn || before.receivedOn !== null;
}

function hasNewFeedback(
  before: { feedback: string },
  now: { feedback: string },
): boolean {
  const feedback = now.feedback.trim();
  return feedback !== "" && feedback !== before.feedback;
}

type DraftState = Pick<Essay, "status" | "draft"> & {
  earlierDrafts: { number: number }[];
};

/** Drafts are numbered from 1, and the current one comes after the rest. */
export const draftNumber = ({
  earlierDrafts,
}: Pick<DraftState, "earlierDrafts">): number =>
  (earlierDrafts.at(-1)?.number ?? 0) + 1;

/** Makes room for a new draft, and keeps this one with its feedback. */
export const nextDraft = (essay: Essay): Essay => ({
  ...essay,
  status: "TO_REVIEW",
  draft: "",
  feedback: "",
  nextDue: null,
  earlierDrafts: [
    ...essay.earlierDrafts,
    {
      number: draftNumber(essay),
      draft: essay.draft,
      feedback: essay.feedback,
    },
  ].slice(-MAX_EARLIER_DRAFTS),
});

/** Whether a save brought in a draft that a task had asked for. */
export function draftArrived(
  before: DraftState | null,
  after: DraftState,
): boolean {
  if (!after.draft) return false;
  if (!before?.draft) return true;
  const isNext = draftNumber(after) > draftNumber(before);
  const isNowFinal = after.status === "FINAL" && before.status !== "FINAL";
  const isPastedOver =
    after.status === "TO_REVIEW" &&
    before.status !== "TO_REVIEW" &&
    after.draft !== before.draft;
  return isNext || isNowFinal || isPastedOver;
}

type VersionState = {
  description: string;
  feedback: string;
  receivedOn: unknown;
};

/** The same for an activity. */
export function versionArrived(
  before: VersionState,
  after: VersionState,
): boolean {
  if (!after.description) return false;
  if (after.receivedOn && !before.receivedOn) return true;
  // It came in and was answered in one go.
  return (
    !before.receivedOn &&
    after.description !== before.description &&
    after.feedback !== before.feedback
  );
}

/** A week to write the next one, or less when the deadline comes first. */
function suggestedDueDay(today: IsoDate, deadline: IsoDate | null): IsoDate {
  const inAWeek = addDays(today, 7);
  if (deadline === null || deadline >= inAWeek) return inAWeek;
  const tomorrow = addDays(today, 1);
  return deadline > tomorrow ? deadline : tomorrow;
}

/** When the next one is due. New feedback needs a day that can still come. */
export function nextDueAfter(
  before: { feedback: string; nextDue: IsoDate | null },
  now: { feedback: string },
  today: IsoDate,
  deadline: IsoDate | null = null,
): IsoDate | null {
  const canStillCome = before.nextDue !== null && before.nextDue >= today;
  return hasNewFeedback(before, now) && !canStillCome
    ? suggestedDueDay(today, deadline)
    : before.nextDue;
}
