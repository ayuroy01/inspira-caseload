import { updateStepSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { setStepDone } from "@/server/caseload/application";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) =>
  setStepDone(getDb(), id, await readBody(request, updateStepSchema)),
);
