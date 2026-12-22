import type { ReactNode } from "react";
import { addDays, mondayOf } from "@/lib/dates";
import { countOf, shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { StudentCard } from "./student-card";
import { StudentRow } from "./student-row";

export function WeekReview({
  caseload,
  today,
}: {
  caseload: CaseloadEntry[];
  today: string;
}) {
  const snoozed = caseload.filter((student) => student.snoozedUntil);
  const awake = caseload.filter((student) => !student.snoozedUntil);
  const reviewed = awake.filter((student) => student.review);
  const waiting = awake.filter((student) => !student.review);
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
      <p className="text-soft">
        {shortDate(monday, today)} to {shortDate(addDays(monday, 6), today)}
      </p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        This week
      </h1>
      <p className="mt-2 text-lg">
        <Headline now={now} />
      </p>
      <Progress done={reviewed.length + snoozed.length} left={now.length} />

      <nav
        aria-label="Jump to"
        className="mt-5 grid grid-cols-3 gap-2 sm:gap-3"
      >
        <Count id="now" count={now.length} label="Need you now" />
        <Count id="soon" count={soon.length} label="Keep an eye on" />
        <Count id="on-track" count={onTrack.length} label="On track" />
      </nav>

      <Section id="now" title="Needs you now" count={now.length}>
        {now.length > 0 ? (
          <Cards students={now} today={today} />
        ) : (
          <p>Nobody right now. Nice work.</p>
        )}
      </Section>
      <Section id="soon" title="Keep an eye on" count={soon.length}>
        {soon.length > 0 ? (
          <Cards students={soon} today={today} />
        ) : (
          <p>Nothing to watch.</p>
        )}
      </Section>
      <Section id="on-track" title="On track" count={onTrack.length}>
        <Rows>
          {onTrack.map((student) => (
            <StudentRow
              key={student.id}
              student={student}
              detail={`${student.stageLabel}. ${student.nextSession ? `Next: ${student.nextSession}` : student.lastSession}`}
            />
          ))}
        </Rows>
      </Section>
      {snoozed.length > 0 && (
        <Section id="snoozed" title="Snoozed" count={snoozed.length}>
          <Rows>
            {snoozed.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                detail={`Back on ${shortDate(student.snoozedUntil ?? today, today)}`}
                canPutBack={student.review !== null}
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
    </>
  );
}

function Headline({ now }: { now: CaseloadEntry[] }) {
  const first = now[0];
  if (!first) return "You're caught up. Everyone urgent has been reviewed.";
  return `${countOf(now.length, "student needs", "students need")} you now. Start with ${first.firstName}.`;
}

function Progress({ done, left }: { done: number; left: number }) {
  if (done === 0) return null;
  const total = done + left;
  return (
    <div className="mt-4">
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
  now: "bg-now-tint text-now",
  soon: "bg-soon-tint text-soon",
  "on-track": "bg-brand-tint text-brand",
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
      className={`rounded-2xl p-3 hover:underline sm:p-4 ${LOOKS[id]}`}
    >
      <span className="block text-3xl font-semibold">{count}</span>{" "}
      <span className="text-sm font-medium sm:text-base">{label}</span>
    </a>
  );
}

function Section({
  id,
  title,
  count,
  children,
}: {
  id: string;
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-10">
      <h2 id={`${id}-title`} className="mb-3 text-xl font-semibold">
        {title} <span className="font-normal text-soft">({count})</span>
      </h2>
      {children}
    </section>
  );
}

function Cards({
  students,
  today,
}: {
  students: CaseloadEntry[];
  today: string;
}) {
  return (
    <ul className="space-y-3">
      {students.map((student) => (
        <StudentCard key={student.id} student={student} today={today} />
      ))}
    </ul>
  );
}

function Rows({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-card px-4 py-1 sm:px-5">
      {children}
    </ul>
  );
}
