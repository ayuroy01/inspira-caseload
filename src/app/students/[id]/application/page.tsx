import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApplicationView } from "@/components/application/application-view";
import { counselorToday } from "@/server/caseload/clock";
import { loadStudent } from "@/server/caseload/load-student";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/students/[id]/application">): Promise<Metadata> {
  const student = await loadStudent((await params).id);
  return {
    title: student ? `Application: ${student.name}` : "Student not found",
  };
}

export default async function ApplicationPage({
  params,
}: PageProps<"/students/[id]/application">) {
  const student = await loadStudent((await params).id);
  if (!student) notFound();
  return <ApplicationView student={student} today={counselorToday()} />;
}
