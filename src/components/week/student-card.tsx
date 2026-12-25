import Link from "next/link";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { Reasons } from "./reasons";
import { StudentActions } from "./student-actions";

export function StudentCard({
  student,
  today,
  isFirst,
}: {
  student: CaseloadEntry;
  today: string;
  /** The one to start with. It alone gets the filled button. */
  isFirst: boolean;
}) {
  const isNow = student.group === "now";
  return (
    <li
      className={`rounded-lg bg-card p-4 sm:flex sm:gap-6 sm:p-5 ${isFirst && isNow ? "border-2 border-now" : "border border-line"}`}
    >
      <div className="relative min-w-0 grow wrap-anywhere">
        <h3 className="text-lg font-semibold">
          <Link
            href={`/students/${student.id}`}
            className="stretched-link underline-offset-4 hover:underline"
          >
            {student.name}
          </Link>
        </h3>
        <p className="text-soft">{student.stageLabel}</p>
        <div className="mt-3 mb-4 sm:mb-0">
          <Reasons
            flags={student.flags}
            movedUpBySeveral={student.movedUpBySeveral}
            isUrgent={isNow}
          />
        </div>
      </div>
      <StudentActions student={student} today={today} isFilled={isFirst} />
    </li>
  );
}
