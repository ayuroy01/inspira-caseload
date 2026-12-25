"use client";

import type { ReactNode } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";

/** The student's own words, folded away until someone wants to read them. */
export function Writing({
  summary,
  isOpen = false,
  children,
}: {
  summary: string;
  isOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={isOpen} className="mt-1">
      <summary className="min-h-11 cursor-pointer content-center font-medium text-brand">
        {summary}
      </summary>
      <div className="space-y-3 border-l-2 border-line pl-4">{children}</div>
    </details>
  );
}

export function Feedback({
  text,
  label = "Your feedback",
  canCopy = false,
}: {
  text: string;
  label?: string;
  canCopy?: boolean;
}) {
  const { say } = useAction();
  if (!text) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      say("Feedback copied. Paste it into an email.");
    } catch {
      say("Your browser didn't allow that. Select the text and copy it.");
    }
  }

  return (
    <div className="mt-2 first:mt-0">
      <p className="whitespace-pre-line">
        <span className="font-medium">{label}:</span> {text}
      </p>
      {/* Students don't sign in here, so this is how it reaches them. */}
      {canCopy && (
        <Button look="quiet" className="-ml-4" onClick={() => void copy()}>
          Copy feedback
        </Button>
      )}
    </div>
  );
}
