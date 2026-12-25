import { MAX_EARLIER_DRAFTS } from "@/lib/config";
import type { SaveEssay } from "@/lib/requests";

/** Only what gets saved. An essay on the page knows more than that. */
export const essayBody = (essay: SaveEssay): SaveEssay => ({
  kind: essay.kind,
  title: essay.title,
  maxLength: essay.maxLength,
  status: essay.status,
  draft: essay.draft,
  feedback: essay.feedback,
  // Only a draft that still has to be read is waiting since a day.
  receivedOn: essay.status === "TO_REVIEW" ? essay.receivedOn : null,
  deadlineId: essay.deadlineId,
  earlierDrafts: essay.earlierDrafts,
});

export const newEssay = (
  kind: SaveEssay["kind"],
  title: string,
  maxLength: number | null,
): SaveEssay => ({
  kind,
  title,
  maxLength,
  status: "DRAFTING",
  draft: "",
  feedback: "",
  receivedOn: null,
  deadlineId: null,
  earlierDrafts: [],
});

/** Drafts are numbered from 1, and the current one comes after the rest. */
export const draftNumber = ({ earlierDrafts }: SaveEssay): number =>
  (earlierDrafts.at(-1)?.number ?? 0) + 1;

/** Makes room for a new draft, and keeps this one with its feedback. */
export const nextDraft = (essay: SaveEssay): SaveEssay => ({
  ...essay,
  status: "TO_REVIEW",
  draft: "",
  feedback: "",
  earlierDrafts: [
    ...essay.earlierDrafts,
    {
      number: draftNumber(essay),
      draft: essay.draft,
      feedback: essay.feedback,
    },
  ].slice(-MAX_EARLIER_DRAFTS),
});
