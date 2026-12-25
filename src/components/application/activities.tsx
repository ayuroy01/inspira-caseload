"use client";

import { AMCAS } from "@/lib/application/amcas";
import { countOf } from "@/lib/words";
import type { ActivityRecord } from "@/server/caseload/application";
import { ActivityForm, EMPTY_ACTIVITY } from "./activity-form";
import { EditButton } from "./edit-button";

export function Activities({
  studentId,
  activities,
}: {
  studentId: string;
  activities: ActivityRecord[];
}) {
  return (
    <>
      <p className="text-soft">
        {activities.length} of up to {AMCAS.activities}. Dates and contacts go
        straight into AMCAS.
      </p>
      <ul className="mt-4 divide-y divide-line">
        {activities.map((activity) => (
          <li key={activity.id} className="py-4 first:pt-0 last:pb-0">
            <p className="font-medium">{activity.title}</p>
            <p className="text-soft">
              {[
                activity.hours !== null && countOf(activity.hours, "hour"),
                activity.isMostMeaningful && "Most meaningful",
              ]
                .filter(Boolean)
                .join(". ")}
            </p>
            {activity.problems.length > 0 ? (
              <ul className="text-soon">
                {activity.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            ) : (
              <p className="text-ok">Nothing missing.</p>
            )}
            <div className="mt-2">
              <EditButton
                label={`Open: ${activity.title}`}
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
                Open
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
