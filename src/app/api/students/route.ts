import { listStudentsSchema } from "@/lib/requests";
import { endpoint } from "@/server/api";
import { getCaseload } from "@/server/caseload/caseload";
import { counselorToday } from "@/server/caseload/clock";
import { listStudents } from "@/server/caseload/list-students";
import { getDb } from "@/server/db";

export const GET = endpoint(async (request) => {
  const query = listStudentsSchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  return listStudents(await getCaseload(getDb(), counselorToday()), query);
});
