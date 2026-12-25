import Link from "next/link";
import { GroupPill } from "@/components/ui/group-pill";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { LinkRow } from "./link-row";

const COLUMNS = [
  "Student",
  "Stage",
  "Application",
  "Group",
  "Why",
  "Next deadline",
  "Tasks owed",
  "Last session",
  "Next session",
];

/** Columns of their own when there is room. Otherwise they sit under the name. */
const WIDE_ONLY = ["Stage", "Application"];
const WIDE_COLUMN = "hidden 2xl:table-cell";

/** Typed text can hold a long link. Only that may break inside a word. */
const TYPED = "min-w-36 wrap-anywhere";

/** The wide-screen form of the list: one row each, easy to compare. */
export function StudentTable({
  students,
  readiness,
  today,
}: {
  students: CaseloadEntry[];
  readiness: Record<string, string>;
  today: string;
}) {
  return (
    <div className="mt-4 hidden overflow-hidden rounded-lg border border-line bg-card lg:block">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">All students</caption>
        <thead>
          <tr className="border-b border-line text-sm text-soft">
            {COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                className={`px-3 py-2 font-semibold ${WIDE_ONLY.includes(column) ? WIDE_COLUMN : ""}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {students.map((student) => (
            <LinkRow key={student.id} href={`/students/${student.id}`}>
              <th
                scope="row"
                className="min-w-40 px-3 py-1.5 font-bold wrap-anywhere"
              >
                <Link
                  href={`/students/${student.id}`}
                  className="inline-flex min-h-6 items-center underline-offset-4 hover:underline 2xl:min-h-8"
                >
                  {student.name}
                </Link>
                <span className="block font-normal text-soft 2xl:hidden">
                  {student.stageLabel}
                  <br />
                  {readiness[student.id]}
                </span>
              </th>
              <td className={`px-3 py-1.5 text-soft ${WIDE_COLUMN}`}>
                {student.stageLabel}
              </td>
              <td className={`px-3 py-1.5 ${WIDE_COLUMN}`}>
                {readiness[student.id]}
              </td>
              <td className="px-3 py-1.5">
                <GroupPill group={student.group} />
              </td>
              <td className={`px-3 py-1.5 ${TYPED}`}>{student.mainReason}</td>
              <td className={`px-3 py-1.5 ${TYPED}`}>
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
