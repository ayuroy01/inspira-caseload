import type { NextStep } from "@/lib/priority/types";

/** Where a step that opens a page leads. Null when it opens a form instead. */
export function stepHref(step: NextStep, studentId: string): string | null {
  if (step.action === "open-student") {
    return `/students/${studentId}#${step.section}`;
  }
  if (step.action === "open-application") {
    return `/students/${studentId}/application#essays`;
  }
  return null;
}
