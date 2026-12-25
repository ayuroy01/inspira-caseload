import { updateSessionSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { cancelBooking, updateSession } from "@/server/caseload/actions";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) =>
  updateSession(getDb(), id, await readBody(request, updateSessionSchema)),
);

export const DELETE = endpoint<{ id: string }>((_, { id }) =>
  cancelBooking(getDb(), id),
);
