import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { StudentView } from "@/components/student/student-view";
import { isUnstorable } from "@/server/api";
import { counselorToday } from "@/server/caseload/clock";
import { getStudentDetail } from "@/server/caseload/student-detail";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

/** Loaded once per request, for both the title and the page. */
const load = cache(async (id: string) =>
  isUnstorable(id) ? null : getStudentDetail(getDb(), id, counselorToday()),
);

export async function generateMetadata({
  params,
}: PageProps<"/students/[id]">): Promise<Metadata> {
  const student = await load((await params).id);
  return { title: student?.name ?? "Student not found" };
}

export default async function StudentPage({
  params,
}: PageProps<"/students/[id]">) {
  const student = await load((await params).id);
  if (!student) notFound();
  return (
    <>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4"
      >
        Back to this week
      </Link>
      <StudentView student={student} today={counselorToday()} />
    </>
  );
}
