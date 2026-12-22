import { updateFactSchema } from "@/lib/requests";
import { endpoint, readBody } from "@/server/api";
import { setFactConfirmed } from "@/server/caseload/actions";
import { counselorToday } from "@/server/caseload/clock";
import { getDb } from "@/server/db";

export const PATCH = endpoint<{ id: string }>(async (request, { id }) => {
  const { isConfirmed } = await readBody(request, updateFactSchema);
  await setFactConfirmed(getDb(), id, isConfirmed, counselorToday());
});
