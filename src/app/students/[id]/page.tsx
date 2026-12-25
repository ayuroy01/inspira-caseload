import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudentView } from "@/components/student/student-view";
import { counselorToday } from "@/server/caseload/clock";
import { loadStudent } from "@/server/caseload/load-student";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/students/[id]">): Promise<Metadata> {
  const student = await loadStudent((await params).id);
  return { title: student?.name ?? "Student not found" };
}

export default async function StudentPage({
  params,
}: PageProps<"/students/[id]">) {
  const student = await loadStudent((await params).id);
  if (!student) notFound();
  return <StudentView student={student} today={counselorToday()} />;
}
