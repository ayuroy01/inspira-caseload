"use client";

import { AMCAS } from "@/lib/application/amcas";
import type { Application, EssayRecord } from "@/server/caseload/application";
import { EditButton } from "./edit-button";
import { EssayForm, newEssay } from "./essay-form";
import { Feedback, Writing } from "./writing";

export function Essays({
  studentId,
  application: { essays, deadlines, isSubmitted },
  today,
}: {
  studentId: string;
  application: Application;
  today: string;
}) {
  // Once the application is in, a missing one is only missing from here.
  const needsPersonal =
    !isSubmitted && !essays.some((essay) => essay.kind === "PERSONAL");
  const shared = { studentId, deadlines, today };
  return (
    <>
      {essays.length === 0 && !needsPersonal && <p>None here yet.</p>}
      <ul className="divide-y divide-line">
        {needsPersonal && (
          <li className="py-4 first:pt-0 last:pb-0">
            <h3 className="font-medium">Personal essay</h3>
            <p className="text-soft">No draft here yet</p>
            <div className="mt-2">
              <EditButton
                title="Personal essay"
                form={(close) => (
                  <EssayForm
                    {...shared}
                    start={newEssay(
                      "PERSONAL",
                      "Personal essay",
                      AMCAS.personalEssay,
                    )}
                    onDone={close}
                  />
                )}
              >
                Add the personal essay
              </EditButton>
            </div>
          </li>
        )}
        {essays.map((essay) => (
          <li key={essay.id} className="py-4 first:pt-0 last:pb-0">
            <EssaySummary essay={essay} />
            <div className="mt-2">
              <EditButton
                label={`Edit or give feedback: ${essay.title}`}
                title={essay.title}
                form={(close) => (
                  <EssayForm
                    {...shared}
                    start={essay}
                    id={essay.id}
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
      <div className="mt-4">
        <EditButton
          title="Add a school essay"
          form={(close) => (
            <EssayForm
              {...shared}
              start={newEssay("SCHOOL", "", null)}
              onDone={close}
            />
          )}
        >
          Add a school essay
        </EditButton>
      </div>
    </>
  );
}

function EssaySummary({ essay }: { essay: EssayRecord }) {
  const isWaiting = essay.status === "TO_REVIEW";
  return (
    <>
      <h3 className="font-medium">{essay.title}</h3>
      <p className={isWaiting ? "text-soon" : "text-soft"}>
        {[essay.statusLabel, essay.arrivedLabel].filter(Boolean).join(". ")}
      </p>
      {essay.dueLabel && <p className="text-soft">{essay.dueLabel}</p>}
      <Feedback text={essay.feedback} />
      {essay.draft && (
        <Writing
          summary="Read the draft"
          // The one the counselor came here for.
          isOpen={isWaiting}
        >
          <p className="whitespace-pre-line">{essay.draft}</p>
        </Writing>
      )}
    </>
  );
}
