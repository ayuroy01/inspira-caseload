import type { Stage } from "@/generated/prisma/enums";
import { countOf } from "@/lib/words";

type Progress = {
  stage: Stage;
  isSubmitted: boolean;
  needed: unknown[];
  readyCount: number;
  toReadCount: number;
  essays: unknown[];
  activities: unknown[];
};

const hasNotStarted = ({ stage, essays, activities }: Progress) =>
  stage !== "WRITING" && essays.length === 0 && activities.length === 0;

/** "2 of 4 parts ready. 1 draft waiting for you to read." */
export function readySummary(progress: Progress): string {
  const { isSubmitted, needed, readyCount, toReadCount } = progress;
  const parts: string[] = [];
  const total = needed.length;
  if (isSubmitted) {
    parts.push("The main application is in.");
    parts.push(
      total > 0
        ? `${readyCount} of ${countOf(total, "school essay")} ready.`
        : "No school essays left that we know of.",
    );
  } else if (hasNotStarted(progress)) {
    parts.push("Not writing yet.");
  } else {
    parts.push(`${readyCount} of ${total} parts ready.`);
  }
  if (toReadCount > 0) {
    parts.push(`${countOf(toReadCount, "draft")} waiting for you to read.`);
  }
  return parts.join(" ");
}

/** The same in a few words, for a list. */
export function shortReadiness(progress: Progress): string {
  const { isSubmitted, needed, readyCount } = progress;
  const ready = `${readyCount} of ${needed.length}`;
  if (isSubmitted) {
    return needed.length > 0 ? `Sent, ${ready} essays ready` : "Sent";
  }
  return hasNotStarted(progress) ? "Not started" : `${ready} parts ready`;
}
