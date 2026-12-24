"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { SHELL } from "./width";

export function SiteFooter() {
  const { run, isBusy, error } = useAction();
  const [isAsking, setIsAsking] = useState(false);

  async function reset() {
    const worked = await run({
      request: { method: "POST", path: "/api/demo/reset" },
      done: "The demo is back to how it started.",
    });
    if (worked) setIsAsking(false);
  }

  return (
    <footer className={`${SHELL} pb-28 text-soft`}>
      <p className="border-t border-line pt-4">
        This is a demo. Every student is fictional. Anyone with the link can
        make changes, and everything resets each night.
      </p>
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        className="min-h-11 font-medium text-brand underline underline-offset-4"
      >
        Reset the demo now
      </button>
      {isAsking && (
        <Sheet
          title="Reset the demo?"
          onClose={() => setIsAsking(false)}
          error={error}
        >
          <p className="mb-4">
            This clears every change, for everyone looking at the demo. It
            can&apos;t be undone.
          </p>
          <Button
            look="primary"
            className="w-full"
            disabled={isBusy}
            onClick={() => void reset()}
          >
            Reset it
          </Button>
        </Sheet>
      )}
    </footer>
  );
}
