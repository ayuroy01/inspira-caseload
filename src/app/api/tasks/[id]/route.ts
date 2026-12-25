import { updateTaskSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { removeTask, updateTask } from "@/server/caseload/task-changes";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) =>
  updateTask(getDb(), id, await readBody(request, updateTaskSchema)),
);

export const DELETE = endpoint<{ id: string }>((_, { id }) =>
  removeTask(getDb(), id),
);
