"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import type { Check } from "@/lib/application/checks";
import { andTickedOff, tickedOff } from "./finished";

const STATES = {
  done: { word: "Ready", look: "bg-ok-tint text-ok" },
  todo: { word: "To do", look: "bg-soon-tint text-soon" },
  unknown: { word: "Not known", look: "bg-page text-soft" },
} as const;

export function Checklist({
  checks,
  studentId,
}: {
  checks: Check[];
  studentId: string;
}) {
  return (
    <ul className="divide-y divide-line">
      {checks.map((check, index) => (
        <li
          // Two essays can share a name.
          key={`${index}-${check.label}`}
          className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            <p className="font-medium">{check.label}</p>
            <p className="text-soft">{check.detail}</p>
            <StepButton check={check} studentId={studentId} />
          </div>
          {/* Said in words, so it never depends on color alone. */}
          <span
            className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-semibold ${STATES[check.state].look}`}
          >
            {STATES[check.state].word}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Some parts are only finished when the counselor says so. */
function StepButton({
  check: { label, step, state },
  studentId,
}: {
  check: Check;
  studentId: string;
}) {
  const { run, isBusy } = useAction();
  if (!step) return null;
  const isDone = state === "done";
  const words = isDone ? "Not ready after all" : "Mark ready";
  const change = (to: boolean) => ({
    method: "PATCH" as const,
    path: `/api/students/${studentId}/application`,
    body: { step, isDone: to },
  });
  return (
    <Button
      look={isDone ? "quiet" : "secondary"}
      className={isDone ? "-ml-4" : "mt-2"}
      aria-label={`${words}: ${label}`}
      disabled={isBusy}
      onClick={() =>
        void run({
          request: change(!isDone),
          done: isDone
            ? `${label}: back on the list.`
            : andTickedOff(`${label}: marked ready.`),
          undo: (data) => {
            const request = change(isDone);
            const reopen = tickedOff(data);
            return { ...request, body: { ...request.body, reopen } };
          },
        })
      }
    >
      {words}
    </Button>
  );
}
