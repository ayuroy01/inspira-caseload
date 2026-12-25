import { countOf } from "@/lib/words";
import type { Application } from "@/server/caseload/application";

/** "2 of 6 ready. 1 draft waiting for you to read." */
export function readySummary({
  isSubmitted,
  checks,
  readyCount,
  toReadCount,
}: Application): string {
  const parts: string[] = [];
  if (isSubmitted) parts.push("The main application is in.");
  if (checks.length > 0) parts.push(`${readyCount} of ${checks.length} ready.`);
  else parts.push("No school essays left that we know of.");
  if (toReadCount > 0) {
    parts.push(`${countOf(toReadCount, "draft")} waiting for you to read.`);
  }
  return parts.join(" ");
}
