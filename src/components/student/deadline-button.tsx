"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";

export function DeadlineButton({
  id,
  title,
  isDone,
}: {
  id: string;
  title: string;
  isDone: boolean;
}) {
  const { run, isBusy } = useAction();
  const path = `/api/deadlines/${id}`;
  const label = isDone ? "Mark not done" : "Mark done";

  return (
    <Button
      disabled={isBusy}
      aria-label={`${label}: ${title}`}
      onClick={() =>
        void run({
          request: { method: "PATCH", path, body: { isDone: !isDone } },
          done: isDone ? "Marked as not done." : "Marked as done.",
          undo: () => ({ method: "PATCH", path, body: { isDone } }),
        })
      }
    >
      {label}
    </Button>
  );
}
