import { saveEssaySchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { addEssay } from "@/server/caseload/application-changes";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const POST = endpoint<{ id: string }>(async (request, { id }) =>
  addEssay(
    getDb(),
    id,
    await readBody(request, saveEssaySchema),
    counselorToday(),
  ),
);
