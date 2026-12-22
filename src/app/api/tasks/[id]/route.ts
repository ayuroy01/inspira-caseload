import { updateTaskSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { updateTask } from "@/server/caseload/actions";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) =>
  updateTask(getDb(), id, await readBody(request, updateTaskSchema)),
);
