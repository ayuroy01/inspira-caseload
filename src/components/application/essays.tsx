"use client";

import { AMCAS } from "@/lib/application/amcas";
import type { EssayRecord } from "@/server/caseload/application";
import { EditButton } from "./edit-button";
import { EssayForm, newEssay } from "./essay-form";

export function Essays({
  studentId,
  essays,
  isSubmitted,
}: {
  studentId: string;
  essays: EssayRecord[];
  isSubmitted: boolean;
}) {
  // Once the application is in, a missing one is only missing from here.
  const needsPersonal =
    !isSubmitted && !essays.some((essay) => essay.kind === "PERSONAL");
  return (
    <>
      {essays.length === 0 && !needsPersonal && <p>None here yet.</p>}
      <ul className="divide-y divide-line">
        {needsPersonal && (
          <li className="py-4 first:pt-0 last:pb-0">
            <p className="font-medium">Personal essay</p>
            <p className="text-soft">Not started</p>
            <div className="mt-2">
              <EditButton
                title="Personal essay"
                form={(close) => (
                  <EssayForm
                    studentId={studentId}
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
          <EssayItem key={essay.id} studentId={studentId} essay={essay} />
        ))}
      </ul>
      <div className="mt-4">
        <EditButton
          title="Add a school essay"
          form={(close) => (
            <EssayForm
              studentId={studentId}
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

function EssayItem({
  studentId,
  essay,
}: {
  studentId: string;
  essay: EssayRecord;
}) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="font-medium">{essay.title}</p>
      <p className={essay.status === "TO_REVIEW" ? "text-soon" : "text-soft"}>
        {essay.statusLabel}
      </p>
      {essay.feedback && (
        <p className="mt-2 whitespace-pre-line">
          <span className="font-medium">Your feedback:</span> {essay.feedback}
        </p>
      )}
      <div className="mt-2">
        <EditButton
          label={`Open: ${essay.title}`}
          title={essay.title}
          form={(close) => (
            <EssayForm
              studentId={studentId}
              start={essay}
              id={essay.id}
              onDone={close}
            />
          )}
        >
          Open
        </EditButton>
      </div>
    </li>
  );
}
