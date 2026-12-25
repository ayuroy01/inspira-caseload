import Link from "next/link";
import { GroupPill } from "@/components/ui/group-pill";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { LinkRow } from "./link-row";

const COLUMNS = [
  "Student",
  "Stage",
  "Group",
  "Why",
  "Next deadline",
  "Tasks owed",
  "Last session",
  "Next session",
];

/** Its own column when there is room. Otherwise it sits under the name. */
const STAGE_COLUMN = "hidden 2xl:table-cell";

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
              <th
                key={column}
                scope="col"
                className={`px-3 py-2 font-semibold ${column === "Stage" ? STAGE_COLUMN : ""}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {students.map((student) => (
            <LinkRow key={student.id} href={`/students/${student.id}`}>
              <th scope="row" className="px-3 py-1.5 font-bold">
                <Link
                  href={`/students/${student.id}`}
                  className="inline-flex min-h-6 items-center underline-offset-4 hover:underline 2xl:min-h-8"
                >
                  {student.name}
                </Link>
                <span className="block font-normal text-soft 2xl:hidden">
                  {student.stageLabel}
                </span>
              </th>
              <td className={`px-3 py-1.5 text-soft ${STAGE_COLUMN}`}>
                {student.stageLabel}
              </td>
              <td className="px-3 py-1.5">
                <GroupPill group={student.group} />
              </td>
              <td className="px-3 py-1.5">{student.flags[0]?.reason}</td>
              <td className="px-3 py-1.5">
                {student.nextDeadline ? (
                  <>
                    {student.nextDeadline.title}{" "}
                    <span className="text-soft">
                      ({student.nextDeadline.when})
                    </span>
                  </>
                ) : (
                  <span className="text-soft">None</span>
                )}
              </td>
              <td className="px-3 py-1.5">{student.openTasks.length}</td>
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
            </LinkRow>
          ))}
        </tbody>
      </table>
    </div>
  );
}
