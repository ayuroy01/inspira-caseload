import type { ReactNode } from "react";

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

export function Feedback({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="mt-2 whitespace-pre-line">
      <span className="font-medium">Your feedback:</span> {text}
    </p>
  );
}
