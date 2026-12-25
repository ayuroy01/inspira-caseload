"use client";

import { AMCAS } from "@/lib/application/amcas";
import { hoursOf, lengthOf } from "@/lib/application/checks";
import { ACTIVITY_LABELS } from "@/lib/labels";
import type {
  ActivityRecord,
  Application,
} from "@/server/caseload/application";
import { ActivityForm, EMPTY_ACTIVITY } from "./activity-form";
import { EditButton } from "./edit-button";
import { Feedback, Writing } from "./writing";

export function Activities({
  studentId,
  application: { activities, hoursDiffer, isSubmitted },
}: {
  studentId: string;
  application: Application;
}) {
  return (
    <>
      <p className="text-soft">
        {activities.length} of up to {AMCAS.activities}.{" "}
        {isSubmitted
          ? "AMCAS doesn't allow changes to these any more."
          : "AMCAS doesn't allow changes to these after submitting."}
      </p>
      {hoursDiffer.length > 0 && (
        <div className="mt-4 rounded-lg bg-soon-tint p-4">
          <h3 className="font-medium text-soon">
            Hours that don&apos;t match the profile
          </h3>
          <ul className="mt-1">
            {hoursDiffer.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      <ul className="mt-4 divide-y divide-line">
        {activities.map((activity) => (
          <li key={activity.id} className="py-4 first:pt-0 last:pb-0">
            <ActivitySummary activity={activity} />
            <div className="mt-2">
              <EditButton
                label={`Edit or give feedback: ${activity.title}`}
                title={activity.title}
                form={(close) => (
                  <ActivityForm
                    studentId={studentId}
                    start={activity}
                    id={activity.id}
                    onDone={close}
                  />
                )}
              >
                Edit or give feedback
              </EditButton>
            </div>
          </li>
        ))}
      </ul>
      {activities.length < AMCAS.activities && (
        <div className="mt-4">
          <EditButton
            title="Add an activity"
            form={(close) => (
              <ActivityForm
                studentId={studentId}
                start={EMPTY_ACTIVITY}
                onDone={close}
              />
            )}
          >
            Add an activity
          </EditButton>
        </div>
      )}
    </>
  );
}

function ActivitySummary({ activity }: { activity: ActivityRecord }) {
  const { kind, hours, isMostMeaningful, description, meaning } = activity;
  return (
    <>
      <h3 className="font-medium">{activity.title}</h3>
      <p className="text-soft">
        {[
          ACTIVITY_LABELS[kind],
          hours !== null && hoursOf(hours),
          isMostMeaningful && "Most meaningful",
        ]
          .filter(Boolean)
          .join(". ")}
      </p>
      {/* A number, not a verdict. Fitting the limit doesn't make it good. */}
      {description && (
        <p className="text-soft">
          {lengthOf(description, AMCAS.activityDescription)}
        </p>
      )}
      {activity.problems.length > 0 && (
        <ul className="text-soon">
          {activity.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      <Feedback text={activity.feedback} canCopy />
      {(description || meaning) && (
        <Writing summary="Read it">
          {description && <p className="whitespace-pre-line">{description}</p>}
          {isMostMeaningful && meaning && (
            <p className="whitespace-pre-line">
              <span className="font-medium">Why it mattered:</span> {meaning}
            </p>
          )}
        </Writing>
      )}
    </>
  );
}
