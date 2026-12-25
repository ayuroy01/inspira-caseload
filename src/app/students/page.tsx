import type { Metadata } from "next";
import { StudentList } from "@/components/students/student-list";
import { listStudentsSchema } from "@/lib/requests";
import { getCaseload } from "@/server/caseload/caseload";
import { counselorToday } from "@/server/caseload/clock";
import { listStudents } from "@/server/caseload/list-students";
import { readinessOf } from "@/server/caseload/readiness";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "All students" };

export default async function AllStudentsPage({
  searchParams,
}: PageProps<"/students">) {
  const params = await searchParams;
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };
  // A hand-edited address should still show a page, so trim over-long values.
  const query = listStudentsSchema.parse({
    search: one("search")?.trim().slice(0, 100),
    stage: one("stage")?.slice(0, 40),
    sort: one("sort"),
    page: one("page"),
    pageSize: one("pageSize"),
  });
  const today = counselorToday();
  const result = listStudents(await getCaseload(getDb(), today), query);
  const ids = result.students.map(({ id }) => id);
  return (
    <StudentList
      result={result}
      readiness={await readinessOf(getDb(), ids, today)}
      query={query}
      today={today}
    />
  );
}
