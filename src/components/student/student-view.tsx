import type { ReactNode } from "react";
import { buttonLook } from "@/components/ui/button";
import { Reasons } from "@/components/week/reasons";
import { TaskList } from "@/components/week/task-list";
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
  const bookFirst = steps[0]?.action !== "open-student";
  const onThisPage = steps.find((step) => step.action === "open-student");

  return (
    <div className="break-words">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {student.name}
      </h1>
      {student.pronouns && <p className="text-soft">{student.pronouns}</p>}
      <p className="mt-1 text-lg">{student.stageLabel}</p>
      {student.cycleYear && <p>Applying to start in {student.cycleYear}</p>}

      <Section id="attention" title="What needs attention">
        <Card>
          {flags.length > 0 ? (
            <Reasons flags={flags} movedUpBySeveral={movedUpBySeveral} />
          ) : (
            <p>Nothing right now.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {onThisPage && (
              <a
                href={`#${onThisPage.section}`}
                className={buttonLook(bookFirst ? "secondary" : "primary")}
              >
                {onThisPage.label}
              </a>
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

      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
        <div className="min-w-0">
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
                  <ul className="space-y-1 text-soft">
                    {student.doneTasks.map((task) => (
                      <li key={task.id}>{task.title}</li>
                    ))}
                  </ul>
                </details>
              )}
            </Card>
          </Section>

          <Section id="deadlines" title="Deadlines">
            <Deadlines deadlines={student.deadlines} />
          </Section>

          <Section id="sessions" title="Sessions">
            <Sessions sessions={student.sessions} />
          </Section>
        </div>
        <div className="min-w-0">
          <Section id="numbers" title="Numbers and dates">
            <Facts facts={student.facts} />
          </Section>

          <Section id="about" title="About">
            <About fields={student.about} />
          </Section>

          {student.schools.length > 0 && (
            <Section id="schools" title="Schools">
              <Card>
                <div className="space-y-4">
                  {student.schools.map((group) => (
                    <div key={group.status}>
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
      </div>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-8">
      <h2 id={`${id}-title`} className="mb-3 text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
