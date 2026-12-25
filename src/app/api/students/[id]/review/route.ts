import { saveReviewSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { clearReview, saveReview } from "@/server/caseload/actions";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const PUT = endpoint<{ id: string }>(async (request, { id }) =>
  saveReview(
    getDb(),
    id,
    await readBody(request, saveReviewSchema),
    counselorToday(),
  ),
);

export const DELETE = endpoint<{ id: string }>((_, { id }) =>
  clearReview(getDb(), id, counselorToday()),
);
