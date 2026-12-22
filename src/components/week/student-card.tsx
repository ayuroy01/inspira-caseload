import Link from "next/link";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { Reasons } from "./reasons";
import { StudentActions } from "./student-actions";

export function StudentCard({
  student,
  today,
}: {
  student: CaseloadEntry;
  today: string;
}) {
  return (
    <li className="rounded-2xl border border-line bg-card p-4 sm:flex sm:gap-6 sm:p-5">
      <div className="min-w-0 grow">
        <h3 className="text-lg font-semibold">
          <Link
            href={`/students/${student.id}`}
            className="underline-offset-4 hover:underline"
          >
            {student.name}
          </Link>
        </h3>
        <p className="text-soft">{student.stageLabel}</p>
        <div className="mt-3 mb-4 sm:mb-0">
          <Reasons
            flags={student.flags}
            movedUpBySeveral={student.movedUpBySeveral}
          />
        </div>
      </div>
      <StudentActions student={student} today={today} />
    </li>
  );
}
