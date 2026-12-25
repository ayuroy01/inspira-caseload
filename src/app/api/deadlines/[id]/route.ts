import { updateDeadlineSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { setDeadlineDone } from "@/server/caseload/actions";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) => {
  const { isDone } = await readBody(request, updateDeadlineSchema);
  await setDeadlineDone(getDb(), id, isDone);
});
