import { addTaskSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { addTask } from "@/server/caseload/actions";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const POST = endpoint<{ id: string }>(async (request, { id }) =>
  addTask(
    getDb(),
    id,
    await readBody(request, addTaskSchema),
    counselorToday(),
  ),
);
