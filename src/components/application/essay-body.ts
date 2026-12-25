import type { Essay } from "@/lib/requests";

/** Only what gets saved. An essay on the page knows more than that. */
export const essayBody = (essay: Essay): Essay => ({
  kind: essay.kind,
  title: essay.title,
  maxLength: essay.maxLength,
  status: essay.status,
  draft: essay.draft,
  feedback: essay.feedback,
  receivedOn: essay.receivedOn,
  deadlineId: essay.deadlineId,
  earlierDrafts: essay.earlierDrafts,
  nextDue: essay.nextDue,
});

export const newEssay = (
  kind: Essay["kind"],
  title: string,
  maxLength: number | null,
): Essay => ({
  kind,
  title,
  maxLength,
  status: "DRAFTING",
  draft: "",
  feedback: "",
  receivedOn: null,
  deadlineId: null,
  earlierDrafts: [],
  nextDue: null,
});
