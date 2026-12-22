import { bookSessionSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { bookSession } from "@/server/caseload/actions";
import { getDb } from "@/server/db";

export const POST = endpoint<{ id: string }>(async (request, { id }) =>
  bookSession(getDb(), id, await readBody(request, bookSessionSchema)),
);
