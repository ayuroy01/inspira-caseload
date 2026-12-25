import { saveActivitySchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import {
  removeActivity,
  saveActivity,
} from "@/server/caseload/application-changes";
import { getDb } from "@/server/db";

export const PUT = endpoint<{ id: string }>(async (request, { id }) =>
  saveActivity(getDb(), id, await readBody(request, saveActivitySchema)),
);

export const DELETE = endpoint<{ id: string }>((_, { id }) =>
  removeActivity(getDb(), id),
);
