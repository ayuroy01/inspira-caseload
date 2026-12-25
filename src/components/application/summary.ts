import { countOf } from "@/lib/words";
import type { Application } from "@/server/caseload/application";

/** "2 of 3 ready to submit. 1 draft waiting for you to read." */
export function readySummary({
  stage,
  isSubmitted,
  needed,
  readyCount,
  toReadCount,
  essays,
  activities,
}: Application): string {
  const parts: string[] = [];
  const total = needed.length;
  if (isSubmitted) {
    parts.push("The main application is in.");
    parts.push(
      total > 0
        ? `${readyCount} of ${countOf(total, "school essay")} ready.`
        : "No school essays left that we know of.",
    );
  } else if (
    stage !== "WRITING" &&
    essays.length === 0 &&
    activities.length === 0
  ) {
    parts.push("Not writing yet.");
  } else {
    parts.push(`${readyCount} of ${total} ready to submit.`);
  }
  if (toReadCount > 0) {
    parts.push(`${countOf(toReadCount, "draft")} waiting for you to read.`);
  }
  return parts.join(" ");
}
