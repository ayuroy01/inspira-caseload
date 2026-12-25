import Link from "next/link";
import type { ReactNode } from "react";
import { readySummary } from "@/lib/application/summary";
import type { StudentDetail } from "@/server/caseload/student-detail";
import { Activities } from "./activities";
import { Checklist } from "./checklist";
import { Essays } from "./essays";

export function ApplicationView({
  student,
  today,
}: {
  student: StudentDetail;
  today: string;
}) {
  const { application } = student;
  const { needed, canFollow, activities, isSubmitted } = application;
  return (
    <div className="wrap-anywhere">
      <Link
        href={`/students/${student.id}`}
        className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4"
      >
        Back to {student.name}
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Application
      </h1>
      <p className="mt-1 text-lg">
        {student.name}. {student.stageLabel}
      </p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-[22rem_minmax(0,1fr)_minmax(0,1fr)]">
        <Section
          id="ready"
          title={isSubmitted ? "School essays" : "Ready to submit?"}
        >
          <p className="mb-4">{readySummary(application)}</p>
          <Checklist checks={needed} studentId={student.id} />
          {canFollow.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold">These can come later</h3>
              <p className="mb-4 text-soft">
                AMCAS lets you submit first. It starts checking the application
                once all the transcripts are in.
              </p>
              <Checklist checks={canFollow} studentId={student.id} />
            </>
          )}
        </Section>
        <Section id="essays" title="Essays" owner={student.name}>
          <Essays student={student} application={application} today={today} />
        </Section>
        {/* Too late to add any once the application is in. */}
        {(!isSubmitted || activities.length > 0) && (
          <Section id="activities" title="Activities">
            <Activities
              student={student}
              application={application}
              today={today}
            />
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  id,
  title,
  owner,
  children,
}: {
  id: string;
  title: string;
  /** Whose it is, for a section that phones jump straight to. */
  owner?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      // From lg it starts near the top, so jumping to it can show it all.
      className="min-w-0 rounded-lg border border-line bg-card p-4 sm:p-5 lg:scroll-mt-96"
    >
      <h2 id={`${id}-title`} className="text-xl font-semibold">
        {title}
      </h2>
      {owner && <p className="text-soft lg:hidden">{owner}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
