"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";

export function SessionAnswer({
  id,
  label,
  time,
}: {
  id: string;
  label: string;
  time: string;
}) {
  const { run, isBusy } = useAction();
  const path = `/api/sessions/${id}`;

  function answer(status: "COMPLETED" | "NO_SHOW", done: string) {
    void run({
      request: { method: "PATCH", path, body: { status } },
      done,
      undo: () => ({
        method: "PATCH",
        path,
        body: { status: "SCHEDULED" },
      }),
    });
  }

  return (
    <div className="mt-2 flex gap-2">
      <Button
        disabled={isBusy}
        aria-label={`Yes, this happened: ${label}, ${time}`}
        onClick={() => answer("COMPLETED", "Saved as held.")}
      >
        Yes
      </Button>
      <Button
        disabled={isBusy}
        aria-label={`No, this was missed: ${label}, ${time}`}
        onClick={() => answer("NO_SHOW", "Saved as missed.")}
      >
        No
      </Button>
    </div>
  );
}
