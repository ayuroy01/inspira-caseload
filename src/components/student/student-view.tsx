import Link from "next/link";
import type { ReactNode } from "react";
import { buttonLook } from "@/components/ui/button-look";
import { Reasons } from "@/components/week/reasons";
import { readySummary } from "@/lib/application/summary";
import { AddTaskButton } from "@/components/week/add-task-button";
import { stepHref } from "@/components/week/step-href";
import { DoneTasks, TaskList } from "@/components/week/task-list";
import type { StudentDetail } from "@/server/caseload/student-detail";
import { About } from "./about";
import { BookButton } from "./book-button";
import { Card } from "./card";
import { Deadlines } from "./deadlines";
import { Facts } from "./facts";
import { Sessions } from "./sessions";

export function StudentView({
  student,
  today,
}: {
  student: StudentDetail;
  today: string;
}) {
  const { flags, movedUpBySeveral } = student.priority;
  const steps = flags.map((flag) => flag.nextStep);
  const booking = steps.find((step) => step.action === "book-session");
  // The most pressing reason decides which button stands out.
  const bookFirst = !steps[0] || !stepHref(steps[0], student.id);
  const toOpen = steps.find((step) => stepHref(step, student.id));

  const topBorder = TOP_BORDERS[student.priority.group];

  return (
    // Three columns from xl: who and why stays put while the rest scrolls.
    <div className="wrap-anywhere xl:grid xl:grid-cols-[22rem_minmax(0,1fr)_minmax(0,1fr)] xl:items-start xl:gap-6">
      <div className="xl:sticky xl:top-18 xl:-m-1 xl:max-h-[calc(100dvh-5rem)] xl:overflow-y-auto xl:p-1">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4"
        >
          Back to this week
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {student.name}
        </h1>
        {student.pronouns && <p className="text-soft">{student.pronouns}</p>}
        <p className="mt-1 text-lg">{student.stageLabel}</p>
        {student.cycleYear && <p>Applying to start in {student.cycleYear}</p>}

        <Section
          id="attention"
          title="What needs attention"
          className={`xl:border-t-6 ${topBorder}`}
        >
          <Card>
            {flags.length > 0 ? (
              <Reasons flags={flags} movedUpBySeveral={movedUpBySeveral} />
            ) : (
              <p>Nothing right now.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {toOpen && (
                <Link
                  href={stepHref(toOpen, student.id) ?? ""}
                  className={buttonLook(bookFirst ? "secondary" : "primary")}
                >
                  {toOpen.label}
                </Link>
              )}
              <BookButton
                look={bookFirst ? "primary" : "secondary"}
                student={{ id: student.id, firstName: student.firstName }}
                today={today}
                kind={booking?.sessionKind ?? "CHECK_IN"}
              />
            </div>
          </Card>
        </Section>
      </div>

      {/* On phones the columns dissolve into one, with Schools last. */}
      <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-6 xl:contents">
        <div className="contents min-w-0 lg:block">
          <Section id="tasks" title="Tasks">
            <Card>
              <TaskList
                student={{ openTasks: student.openTasks }}
                today={today}
              />
              {student.doneTasks.length > 0 && (
                <details className="mt-3">
                  <summary className="min-h-11 py-2.5 font-medium">
                    Done ({student.doneTasks.length})
                  </summary>
                  <DoneTasks tasks={student.doneTasks} />
                </details>
              )}
              <div className="mt-4">
                <AddTaskButton
                  student={{ id: student.id, firstName: student.firstName }}
                  today={today}
                />
              </div>
            </Card>
          </Section>

          <Section id="application" title="Application">
            <Card>
              <p>{readySummary(student.application)}</p>
              <Link
                href={`/students/${student.id}/application`}
                className={`mt-3 ${buttonLook("secondary")}`}
              >
                Essays and activities
              </Link>
            </Card>
          </Section>

          <Section id="deadlines" title="Deadlines">
            <Deadlines deadlines={student.deadlines} />
          </Section>

          <Section id="sessions" title="Sessions">
            <Sessions sessions={student.sessions} />
          </Section>

          {student.reviewNotes.length > 0 && (
            <Section id="notes" title="Your notes">
              <Card>
                <ul className="divide-y divide-line">
                  {student.reviewNotes.map((note) => (
                    <li key={note.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-soft">{note.weekLabel}</p>
                      <p className="whitespace-pre-line">{note.text}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            </Section>
          )}

          {student.schools.length > 0 && (
            <Section
              id="schools"
              title="Schools"
              className="order-last lg:order-none"
            >
              <Card>
                <div className="space-y-4">
                  {student.schools.map((group) => (
                    <div
                      key={group.status}
                      className="sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3"
                    >
                      <h3 className="font-semibold">{group.label}</h3>
                      <ul>
                        {group.names.map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Card>
            </Section>
          )}
        </div>
        <div className="contents min-w-0 lg:block">
          <Section id="numbers" title="Numbers and dates">
            <Facts facts={student.facts} />
          </Section>

          <Section id="about" title="About">
            <About fields={student.about} />
          </Section>
        </div>
      </div>
    </div>
  );
}

const TOP_BORDERS = {
  now: "xl:border-t-now-solid",
  soon: "xl:border-t-soon",
  "on-track": "xl:border-t-ok",
};

/** From xl the heading moves inside the card, to save height. */
function Section({
  id,
  title,
  className = "",
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`mt-8 xl:rounded-lg xl:border xl:border-line xl:bg-card xl:p-5 xl:first:mt-0 not-first:xl:mt-6 ${className}`}
    >
      <h2 id={`${id}-title`} className="mb-3 text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
