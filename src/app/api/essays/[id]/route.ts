import { removeSchema, saveEssaySchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { removeEssay, saveEssay } from "@/server/caseload/application-changes";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const PUT = endpoint<{ id: string }>(async (request, { id }) =>
  saveEssay(
    getDb(),
    id,
    await readBody(request, saveEssaySchema),
    counselorToday(),
  ),
);

export const DELETE = endpoint<{ id: string }>(async (request, { id }) =>
  removeEssay(getDb(), id, await readBody(request, removeSchema)),
);
