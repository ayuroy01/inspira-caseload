import type { Ref } from "react";
import { GroupPill } from "@/components/ui/group-pill";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { AddTaskButton } from "./add-task-button";
import { Reasons } from "./reasons";
import { StudentActions } from "./student-actions";

/** Everything needed to deal with the chosen student without leaving the list. */
export function StudentPanel({
  student,
  today,
  headingRef,
}: {
  student: CaseloadEntry;
  today: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const isNow = student.group === "now";
  return (
    <section
      aria-labelledby="panel-name"
      className={`max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-lg border border-t-6 border-line bg-card p-6 wrap-anywhere ${isNow ? "border-t-now-solid" : "border-t-soon"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2
          id="panel-name"
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 text-2xl font-semibold"
        >
          {student.name}
        </h2>
        <GroupPill group={student.group} />
      </div>
      <p className="mt-1 text-soft">
        {student.stageLabel}. {student.lastSession}.{" "}
        {student.nextSession
          ? `Next: ${student.nextSession}.`
          : "Nothing booked."}
      </p>
      <div className="my-4 text-lg">
        <Reasons
          flags={student.flags}
          movedUpBySeveral={student.movedUpBySeveral}
          isUrgent={isNow}
        />
      </div>
      <StudentActions student={student} today={today} inPanel />
      {student.lastNote && (
        <p className="mt-4 whitespace-pre-line text-soft">
          <span className="font-semibold">From the last session:</span>{" "}
          {student.lastNote}
        </p>
      )}
      {student.lastReviewNote && (
        <p className="mt-4 whitespace-pre-line text-soft">
          <span className="font-semibold">
            Your note, {student.lastReviewNote.weekLabel.toLowerCase()}:
          </span>{" "}
          {student.lastReviewNote.text}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <h3 className="text-lg font-semibold">
          What {student.firstName} owes you
        </h3>
        <AddTaskButton student={student} today={today} />
      </div>
      {student.openTasks.length === 0 ? (
        <p className="pt-3">Nothing outstanding.</p>
      ) : (
        <ul className="divide-y divide-line">
          {student.openTasks.map((task) => (
            <li key={task.id} className="py-2">
              <p className="font-semibold">{task.title}</p>
              <p className={task.isLate ? "text-now" : "text-soft"}>
                {task.dueLabel}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
