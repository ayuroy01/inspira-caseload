import { saveActivitySchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { addActivity } from "@/server/caseload/application-changes";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const POST = endpoint<{ id: string }>(async (request, { id }) =>
  addActivity(
    getDb(),
    id,
    await readBody(request, saveActivitySchema),
    counselorToday(),
  ),
);
