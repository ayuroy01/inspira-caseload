"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { AMCAS, EXPERIENCE_TYPES } from "@/lib/application/amcas";
import { hoursOf, lengthOf } from "@/lib/application/checks";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type {
  ActivityRecord,
  Application,
} from "@/server/caseload/application";
import { activityBody } from "./activity-body";
import { ActivityForm } from "./activity-form";
import { EditButton } from "./edit-button";
import { Feedback, Writing } from "./writing";

export function Activities({
  student,
  application: { activities, hoursDiffer, spread, isSubmitted },
  today,
}: {
  student: { id: string; name: string };
  application: Application;
  today: string;
}) {
  const shared = { studentId: student.id, today };
  return (
    <>
      <p className="text-soft">
        {activities.length} of up to {AMCAS.activities}.{" "}
        {isSubmitted
          ? "AMCAS doesn't allow changes to these any more."
          : "AMCAS doesn't allow changes to these after submitting."}
      </p>
      {activities.length > 0 && <Spread spread={spread} />}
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
            <div className="mt-2 flex flex-wrap gap-2">
              <EditButton
                label={`Edit or give feedback: ${activity.title}`}
                title={`${student.name}: ${activity.title}`}
                form={(close) => (
                  <ActivityForm
                    {...shared}
                    saved={activity}
                    id={activity.id}
                    onDone={close}
                  />
                )}
              >
                Edit or give feedback
              </EditButton>
              {activity.isWaiting && <LooksGood activity={activity} />}
            </div>
          </li>
        ))}
      </ul>
      {activities.length < AMCAS.activities && (
        <div className="mt-4">
          <EditButton
            title={`${student.name}: add an activity`}
            form={(close) => <ActivityForm {...shared} onDone={close} />}
          >
            Add an activity
          </EditButton>
        </div>
      )}
    </>
  );
}

/** Shows at a glance which side of a student's experience is thin. */
function Spread({ spread }: { spread: Application["spread"] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-page p-4">
      {spread.map(({ name, detail, isEmpty }) => (
        <div key={name}>
          <dt className="font-medium">{name}</dt>
          <dd className={isEmpty ? "text-soon" : "text-soft"}>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** With up to 15 to read, most only need a nod. */
function LooksGood({ activity }: { activity: ActivityRecord }) {
  const { run, isBusy } = useAction();
  const path = `/api/activities/${activity.id}`;
  const before = activityBody(activity);
  return (
    <Button
      disabled={isBusy}
      aria-label={`Looks good: ${activity.title}`}
      onClick={() =>
        void run({
          request: {
            method: "PUT",
            path,
            body: { ...before, receivedOn: null },
          },
          done: `${activity.title}: read.`,
          undo: () => ({
            method: "PUT",
            path,
            body: { ...before, reopen: [] },
          }),
        })
      }
    >
      Looks good
    </Button>
  );
}

function ActivitySummary({ activity }: { activity: ActivityRecord }) {
  const { kind, hours, hoursToCome, isMostMeaningful, description, meaning } =
    activity;
  const place = [activity.organization, activity.dates, activity.contact];
  return (
    <>
      <h3 className="font-medium">{activity.title}</h3>
      {activity.isWaiting && (
        <p className="text-soon">
          {ESSAY_STATUS_LABELS.TO_REVIEW}. {activity.arrivedLabel}
        </p>
      )}
      <p className="text-soft">
        {[
          EXPERIENCE_TYPES[kind],
          hours !== null && hoursOf(hours),
          hoursToCome && `${hoursToCome.toLocaleString("en-US")} still to come`,
          isMostMeaningful && "Most meaningful",
        ]
          .filter(Boolean)
          .join(". ")}
      </p>
      {place.some(Boolean) && (
        <p className="text-soft">{place.filter(Boolean).join(". ")}</p>
      )}
      {/* A number, not a verdict. Fitting the limit doesn't make it good. */}
      {description && (
        <p className="text-soft">
          {lengthOf(description, AMCAS.activityDescription)}
        </p>
      )}
      {activity.nextDueLabel && (
        <p className="text-soft">{activity.nextDueLabel}</p>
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
        <Writing summary="Read it" isOpen={activity.isWaiting}>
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
