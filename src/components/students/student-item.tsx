import Link from "next/link";
import { GroupPill } from "@/components/ui/group-pill";
import { countOf, shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";

export function StudentItem({
  student,
  readiness,
  today,
}: {
  student: CaseloadEntry;
  /** How far the application is, in a few words. */
  readiness: string;
  today: string;
}) {
  return (
    <li className="relative -mx-4 px-4 py-3 wrap-anywhere hover:bg-brand-tint sm:-mx-5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 className="min-w-0 text-lg font-semibold">
          <Link
            href={`/students/${student.id}`}
            className="stretched-link inline-flex min-h-11 items-center underline-offset-4 hover:underline"
          >
            {student.name}
          </Link>
        </h2>
        <p>
          <GroupPill group={student.group} />
        </p>
      </div>
      <p className="text-soft">{student.stageLabel}</p>
      <p className="text-soft">Application: {readiness}</p>
      {student.mainReason && <p>{student.mainReason}</p>}
      {student.nextDeadline && (
        <p className="text-soft">
          Next deadline: {student.nextDeadline.title} (
          {student.nextDeadline.when})
        </p>
      )}
      <p className="text-soft">
        {countOf(student.openTasks.length, "task")} owed
      </p>
      <p className="text-soft">{student.lastSession}</p>
      <p className="text-soft">
        {student.nextSession
          ? `Next: ${student.nextSession}`
          : "Nothing booked"}
      </p>
      {student.snoozedUntil && (
        <p className="text-soft">
          Snoozed until {shortDate(student.snoozedUntil, today)}
        </p>
      )}
    </li>
  );
}
