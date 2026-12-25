"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import type { FactEntry } from "@/server/caseload/student-detail";

/** One button per version, each in the words it was written in. */
export function FactChoices({
  label,
  choices,
  confirmedId,
}: {
  label: string;
  choices: FactEntry["records"];
  confirmedId: string | null;
}) {
  const { run, isBusy } = useAction();

  return (
    <>
      <p className="text-soon">Which is right?</p>
      <div className="mt-2 flex flex-col gap-2">
        {choices.map((choice) => {
          const path = `/api/facts/${choice.id}`;
          return (
            <Button
              key={choice.id}
              look="choice"
              className="w-full min-w-0 flex-col text-left"
              disabled={isBusy}
              onClick={() =>
                void run({
                  request: {
                    method: "PATCH",
                    path,
                    body: { isConfirmed: true },
                  },
                  done: `${label} confirmed.`,
                  undo: () => ({
                    method: "PATCH",
                    path,
                    body: { isConfirmed: false },
                  }),
                })
              }
            >
              <span className="sr-only">Use this for {label}: </span>
              <span className="w-full wrap-anywhere">
                {choice.rawText}
              </span>{" "}
              <span className="w-full text-sm font-normal text-soft">
                From the {choice.sourceName}. {choice.recordedLabel}.
                {choice.id === confirmedId && " You confirmed this before."}
              </span>
            </Button>
          );
        })}
      </div>
    </>
  );
}

export function ChangeFactButton({ id, label }: { id: string; label: string }) {
  const { run, isBusy } = useAction();
  const path = `/api/facts/${id}`;

  return (
    <Button
      disabled={isBusy}
      aria-label={`Change ${label}`}
      onClick={() =>
        void run({
          request: { method: "PATCH", path, body: { isConfirmed: false } },
          done: `${label} is no longer confirmed.`,
          undo: () => ({
            method: "PATCH",
            path,
            body: { isConfirmed: true },
          }),
        })
      }
    >
      Change
    </Button>
  );
}
