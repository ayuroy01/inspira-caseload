"use client";

import { useEffect, useRef } from "react";
import { AMCAS } from "@/lib/application/amcas";
import { draftNumber, nextDraft } from "@/lib/application/turns";
import type { Application, EssayRecord } from "@/server/caseload/application";
import { EditButton } from "./edit-button";
import { newEssay } from "./essay-body";
import { EssayForm } from "./essay-form";
import { WhatChanged } from "./what-changed";
import { Feedback, Writing } from "./writing";

export function Essays({
  student,
  application: { essays, deadlines, isSubmitted },
  today,
}: {
  student: { id: string; name: string };
  application: Application;
  today: string;
}) {
  // Once the application is in, a missing one is only missing from here.
  const needsPersonal =
    !isSubmitted && !essays.some((essay) => essay.kind === "PERSONAL");
  const shared = { studentId: student.id, deadlines, today };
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
                title={`${student.name}: Personal essay`}
                form={(close) => (
                  <EssayForm
                    {...shared}
                    saved={newEssay(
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
        {essays.map((essay) => {
          const edit = essay.draft ? "Edit or give feedback" : "Add the draft";
          return (
            <li key={essay.id} className="py-4 first:pt-0 last:pb-0">
              <EssaySummary essay={essay} />
              <div className="mt-2 flex flex-wrap gap-2">
                <EditButton
                  label={`${edit}: ${essay.title}`}
                  title={`${student.name}: ${essay.title}`}
                  form={(close) => (
                    <EssayForm
                      {...shared}
                      saved={essay}
                      id={essay.id}
                      onDone={close}
                    />
                  )}
                >
                  {edit}
                </EditButton>
                {essay.status === "DRAFTING" && essay.draft && (
                  <EditButton
                    label={`Add the next draft: ${essay.title}`}
                    title={`${student.name}: ${essay.title}, draft ${draftNumber(essay) + 1}`}
                    form={(close) => (
                      <EssayForm
                        {...shared}
                        saved={essay}
                        start={nextDraft(essay)}
                        id={essay.id}
                        onDone={close}
                      />
                    )}
                  >
                    Add the next draft
                  </EditButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4">
        <EditButton
          title={`${student.name}: add a school essay`}
          form={(close) => (
            <EssayForm
              {...shared}
              saved={newEssay("SCHOOL", "", null)}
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
  const { status, draft, earlierDrafts } = essay;
  const isWaiting = status === "TO_REVIEW";
  const number = draftNumber(essay);
  const lastDraft = earlierDrafts.at(-1);

  // A draft that's been answered folds away, which moves everything else.
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [status]);

  return (
    <>
      <h3 ref={heading} className="scroll-mt-20 font-medium">
        {essay.title}
      </h3>
      <p className={isWaiting ? "text-soon" : "text-soft"}>
        {[lastDraft && `Draft ${number}`, essay.statusLabel, essay.arrivedLabel]
          .filter(Boolean)
          .join(". ")}
      </p>
      {essay.lengthLabel && <p className="text-soft">{essay.lengthLabel}</p>}
      {essay.dueLabel && <p className="text-soft">{essay.dueLabel}</p>}
      {essay.nextDueLabel && <p className="text-soft">{essay.nextDueLabel}</p>}
      <Feedback text={essay.feedback} canCopy />
      {draft && (
        <Writing
          summary="Read the draft"
          // The one the counselor came here for.
          isOpen={isWaiting}
        >
          <p className="whitespace-pre-line">{draft}</p>
        </Writing>
      )}
      {draft && lastDraft && (
        <WhatChanged
          since={`draft ${lastDraft.number}`}
          before={lastDraft.draft}
          after={draft}
        />
      )}
      {/* The newest first, since that's the one to compare with. */}
      {earlierDrafts.toReversed().map((earlier) => (
        <Writing key={earlier.number} summary={`Read draft ${earlier.number}`}>
          <Feedback text={earlier.feedback} />
          <p className="whitespace-pre-line">{earlier.draft}</p>
        </Writing>
      ))}
    </>
  );
}
