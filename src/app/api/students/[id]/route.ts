import { endpoint, notFound } from "@/server/api";
import { counselorToday } from "@/server/caseload/clock";
import { getStudentDetail } from "@/server/caseload/student-detail";
import { getDb } from "@/server/db";

export const GET = endpoint<{ id: string }>(async (_, { id }) => {
  const student = await getStudentDetail(getDb(), id, counselorToday());
  if (!student) throw notFound("student");
  return student;
});
