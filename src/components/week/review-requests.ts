import type { Action } from "@/components/ui/action-provider";
import type { SaveReview } from "@/lib/requests";
import type { ApiRequest } from "@/lib/send";
import type { CaseloadEntry } from "@/server/caseload/caseload";

type Reviewed = Pick<
  CaseloadEntry,
  "id" | "firstName" | "review" | "isReviewed"
>;

/** Saves a review. Undo puts back exactly what was there before. */
export function reviewAction(
  { id, review, isReviewed }: Reviewed,
  body: SaveReview,
  done: string,
): Action {
  const path = `/api/students/${id}/review`;
  const before: ApiRequest =
    review && isReviewed
      ? { method: "PUT", path, body: review }
      : { method: "DELETE", path };
  return { request: { method: "PUT", path, body }, done, undo: () => before };
}

/** Moves a student back onto this week's list. */
export function putBackAction({ id, firstName, review }: Reviewed): Action {
  const path = `/api/students/${id}/review`;
  return {
    request: { method: "DELETE", path },
    done: review?.note
      ? `${firstName} is back on the list. Your note went with the review.`
      : `${firstName} is back on the list.`,
    undo: () => ({ method: "PUT", path, body: review ?? {} }),
  };
}
