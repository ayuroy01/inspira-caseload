import Link from "next/link";
import { GroupPill } from "@/components/ui/group-pill";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";

const COLUMNS = [
  "Student",
  "Stage",
  "Group",
  "Why",
  "Last session",
  "Next session",
];

/** The wide-screen form of the list: one row each, easy to compare. */
export function StudentTable({
  students,
  today,
}: {
  students: CaseloadEntry[];
  today: string;
}) {
  return (
    <div className="mt-4 hidden overflow-hidden rounded-lg border border-line bg-card lg:block">
      <table className="w-full border-collapse text-left break-words">
        <caption className="sr-only">All students</caption>
        <thead>
          <tr className="border-b border-line text-sm text-soft">
            {COLUMNS.map((column) => (
              <th key={column} scope="col" className="px-3 py-2 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {students.map((student) => (
            <tr key={student.id} className="hover:bg-page">
              <th scope="row" className="px-3 font-bold">
                <Link
                  href={`/students/${student.id}`}
                  className="flex min-h-11 items-center underline-offset-4 hover:underline"
                >
                  {student.name}
                </Link>
              </th>
              <td className="px-3 py-1.5 text-soft">{student.stageLabel}</td>
              <td className="px-3 py-1.5">
                <GroupPill group={student.group} />
              </td>
              <td className="px-3 py-1.5">{student.flags[0]?.reason}</td>
              <td className="px-3 py-1.5">
                {/* The column heading already says "Last session". */}
                {student.lastSessionDay
                  ? student.lastSession.replace(/^Last session /, "")
                  : student.lastSession}
              </td>
              <td className="px-3 py-1.5">
                {student.nextSession ?? (
                  <span className="text-soft">Nothing booked</span>
                )}
                {student.snoozedUntil && (
                  <span className="block text-soft">
                    Snoozed until {shortDate(student.snoozedUntil, today)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
