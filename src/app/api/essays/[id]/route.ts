import { saveEssaySchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { removeEssay, saveEssay } from "@/server/caseload/application";
import { getDb } from "@/server/db";

export const PUT = endpoint<{ id: string }>(async (request, { id }) =>
  saveEssay(getDb(), id, await readBody(request, saveEssaySchema)),
);

export const DELETE = endpoint<{ id: string }>((_, { id }) =>
  removeEssay(getDb(), id),
);
