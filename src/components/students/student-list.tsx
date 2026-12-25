import Link from "next/link";
import { buttonLook } from "@/components/ui/button-look";
import type { ListStudents } from "@/lib/requests";
import { countOf } from "@/lib/words";
import type { listStudents } from "@/server/caseload/list-students";
import { Filters } from "./filters";
import { StudentItem } from "./student-item";
import { StudentTable } from "./student-table";

export function StudentList({
  result: { students, total, page, pageCount },
  readiness,
  query,
  today,
}: {
  result: ReturnType<typeof listStudents>;
  /** How far each application is, by student id. */
  readiness: Record<string, string>;
  query: ListStudents;
  today: string;
}) {
  return (
    <>
      <div className="lg:flex lg:items-baseline lg:gap-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          All students
        </h1>
        <p className="mt-1 text-soft">{countOf(total, "student")}</p>
      </div>
      {/* The key resets the fields when a link changes the search. */}
      <Filters
        key={`${query.search}|${query.stage}|${query.sort}`}
        query={query}
      />

      {students.length === 0 ? (
        <div className="mt-6">
          <p className="mb-3">No students match.</p>
          <Link href="/students" className={buttonLook("secondary")}>
            Show everyone
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-card px-4 sm:px-5 lg:hidden">
            {students.map((student) => (
              <StudentItem
                key={student.id}
                student={student}
                readiness={readiness[student.id] ?? ""}
                today={today}
              />
            ))}
          </ul>
          <StudentTable
            students={students}
            readiness={readiness}
            today={today}
          />
        </>
      )}

      {pageCount > 1 && (
        <nav
          aria-label="Pages"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 lg:justify-end lg:gap-4 lg:[&>span]:hidden"
        >
          {page > 1 ? (
            <Link
              href={pageHref(query, page - 1)}
              className={buttonLook("secondary")}
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <p>
            Page {page} of {pageCount}
          </p>
          {page < pageCount ? (
            <Link
              href={pageHref(query, page + 1)}
              className={buttonLook("secondary")}
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

function pageHref({ search, stage, sort }: ListStudents, page: number): string {
  const params = new URLSearchParams({
    search,
    stage,
    sort,
    page: String(page),
  });
  return `/students?${params}`;
}
