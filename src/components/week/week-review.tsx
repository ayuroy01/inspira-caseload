import Link from "next/link";
import type { ReactNode } from "react";
import { addDays, mondayOf } from "@/lib/dates";
import { countOf, shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { Section } from "./section";
import { applicationHref } from "./step-href";
import { StudentRow } from "./student-row";
import { WeekColumns } from "./week-columns";

export function WeekReview({
  caseload,
  today,
}: {
  caseload: CaseloadEntry[];
  today: string;
}) {
  const snoozed = caseload.filter((student) => student.snoozedUntil);
  const awake = caseload.filter((student) => !student.snoozedUntil);
  const reviewed = awake.filter((student) => student.isReviewed);
  const waiting = awake.filter((student) => !student.isReviewed);
  const inGroup = (group: CaseloadEntry["group"]) =>
    waiting.filter((student) => student.group === group);
  const [now, soon, onTrack] = [
    inGroup("now"),
    inGroup("soon"),
    inGroup("on-track"),
  ];
  const monday = mondayOf(today);

  return (
    <>
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div>
          <p className="text-soft">
            {shortDate(monday, today)} to {shortDate(addDays(monday, 6), today)}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            This week
          </h1>
          <p className="mt-2 text-lg">
            <Headline now={now} />
          </p>
          <DraftsToRead
            students={caseload.filter(({ draftsToRead }) => draftsToRead > 0)}
          />
          <Progress done={reviewed.length + snoozed.length} left={now.length} />
        </div>

        <nav
          aria-label="Jump to"
          className="mt-5 grid grid-cols-3 gap-2 sm:gap-3 lg:flex lg:shrink-0"
        >
          <Count id="now" count={now.length} label="Need you now" />
          <Count id="soon" count={soon.length} label="Keep an eye on" />
          <Count id="on-track" count={onTrack.length} label="On track" />
        </nav>
      </div>

      <WeekColumns now={now} soon={soon} today={today} />

      <Section
        id="on-track"
        title="On track"
        count={onTrack.length}
        band="on-track"
        className="lg:mt-6 lg:overflow-hidden lg:rounded-lg lg:border lg:border-line lg:bg-card"
      >
        <Rows className="lg:grid lg:grid-cols-2 lg:gap-x-6 lg:divide-y-0 lg:rounded-none lg:border-0 xl:grid-cols-3 2xl:grid-cols-4 lg:[&>li]:items-start lg:[&>li]:border-b lg:[&>li]:border-line">
          {onTrack.map((student) => (
            <StudentRow
              key={student.id}
              student={student}
              detail={`${student.stageLabel}. ${student.nextSession ? `Next: ${student.nextSession}` : student.lastSession}`}
            />
          ))}
        </Rows>
      </Section>
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        {snoozed.length > 0 && (
          <Section
            id="snoozed"
            title="Snoozed"
            count={snoozed.length}
            className="lg:mt-6"
          >
            <Rows>
              {snoozed.map((student) => (
                <StudentRow
                  key={student.id}
                  student={student}
                  detail={`Back on ${shortDate(student.snoozedUntil ?? today, today)}`}
                  canPutBack={student.isReviewed}
                />
              ))}
            </Rows>
          </Section>
        )}
        {reviewed.length > 0 && (
          <Section
            id="reviewed"
            title="Reviewed this week"
            count={reviewed.length}
            className="lg:mt-6"
          >
            <Rows>
              {reviewed.map((student) => (
                <StudentRow
                  key={student.id}
                  student={student}
                  detail={student.review?.note ?? student.stageLabel}
                  canPutBack
                />
              ))}
            </Rows>
          </Section>
        )}
      </div>
    </>
  );
}

function Headline({ now }: { now: CaseloadEntry[] }) {
  const first = now[0];
  if (!first) return "You're caught up. Everyone urgent has been reviewed.";
  return `${countOf(now.length, "student needs", "students need")} you now. Start with ${first.firstName}.`;
}

/** The counselor's own homework, whichever group the student is in. */
function DraftsToRead({ students }: { students: CaseloadEntry[] }) {
  if (students.length === 0) return null;
  const count = students.reduce(
    (sum, { draftsToRead }) => sum + draftsToRead,
    0,
  );
  return (
    <p className="flex flex-wrap items-center gap-x-3">
      {countOf(count, "draft")} to read:
      {students.map(({ id, name, readFirst }) => (
        <Link
          key={id}
          href={applicationHref(id, readFirst)}
          className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4 lg:min-h-8"
        >
          {name}
        </Link>
      ))}
    </p>
  );
}

function Progress({ done, left }: { done: number; left: number }) {
  if (done === 0) return null;
  const total = done + left;
  return (
    <div className="mt-4 lg:w-80">
      <p id="progress" className="font-medium">
        {done} of {total} reviewed
      </p>
      <div
        role="progressbar"
        aria-labelledby="progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-2 h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width]"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

const LOOKS: Record<string, string> = {
  now: "bg-now-solid text-white",
  soon: "bg-soon-tint text-soon",
  "on-track": "bg-ok-tint text-ok",
};

function Count({
  id,
  count,
  label,
}: {
  id: string;
  count: number;
  label: string;
}) {
  return (
    <a
      href={`#${id}`}
      className={`rounded-lg p-3 hover:underline sm:p-4 lg:flex lg:items-baseline lg:gap-2 lg:px-4 lg:py-2 ${LOOKS[id]}`}
    >
      <span className="block text-3xl font-semibold lg:text-2xl">{count}</span>{" "}
      <span className="text-sm font-medium sm:text-base">{label}</span>
    </a>
  );
}

function Rows({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <ul
      className={`divide-y divide-line rounded-lg border border-line bg-card px-4 py-1 sm:px-5 ${className}`}
    >
      {children}
    </ul>
  );
}
