import type { IsoDate } from "@/lib/dates";
import { lastSessionDay, RULES } from "./rules";
import { THRESHOLDS } from "./thresholds";
import type { Flag, Group, Priority, StudentSnapshot } from "./types";

/**
 * Works out how much one student needs attention, and why.
 *
 * - The most serious flag decides the group.
 * - Several smaller flags together also count as "now".
 * - No flags means on track.
 */
export function prioritize(student: StudentSnapshot, today: IsoDate): Priority {
  // Array sort keeps equal items in place, so rule order breaks ties.
  const flags = RULES.flatMap((rule) => rule(student, today)).sort(
    (a, b) => levelRank(a) - levelRank(b) || compareDeadline(a, b),
  );
  const hasUrgent = flags.some((flag) => flag.level === "now");
  const movedUpBySeveral =
    !hasUrgent && flags.length >= THRESHOLDS.smallFlagsThatAddUp;

  let group: Group = "on-track";
  if (hasUrgent || movedUpBySeveral) group = "now";
  else if (flags.length > 0) group = "soon";

  return {
    group,
    flags,
    movedUpBySeveral,
    isSnoozed: isSnoozed(student, flags, group, today),
  };
}

/** Snoozed until the date passes, or something new becomes urgent. */
function isSnoozed(
  { snooze }: StudentSnapshot,
  flags: Flag[],
  group: Group,
  today: IsoDate,
): boolean {
  if (!snooze || snooze.until <= today) return false;
  return !urgentKeys(flags, group).some(
    (key) => !snooze.seenFlags.includes(key),
  );
}

/** What the counselor has seen as urgent. Saved when they snooze. */
export function urgentKeys(flags: Flag[], group: Group): string[] {
  const keys = flags
    .filter((flag) => flag.level === "now")
    .flatMap((flag) => flag.keys);
  return group === "now" && keys.length === 0 ? ["several"] : keys;
}

const GROUP_ORDER: Group[] = ["now", "soon", "on-track"];

/**
 * The order of the weekly review: group, then nearest deadline, then most
 * reasons, then longest since the last session, then name.
 */
export function inReviewOrder<
  T extends { student: StudentSnapshot; priority: Priority },
>(entries: T[]): T[] {
  return [...entries].sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.priority.group) -
        GROUP_ORDER.indexOf(b.priority.group) ||
      compareDates(
        nearestDeadline(a.priority.flags),
        nearestDeadline(b.priority.flags),
      ) ||
      b.priority.flags.length - a.priority.flags.length ||
      (lastSessionDay(a.student) ?? "").localeCompare(
        lastSessionDay(b.student) ?? "",
      ) ||
      a.student.name.localeCompare(b.student.name),
  );
}

function levelRank(flag: Flag): number {
  return flag.level === "now" ? 0 : 1;
}

function compareDeadline(a: Flag, b: Flag): number {
  return compareDates(a.deadline, b.deadline);
}

function nearestDeadline(flags: Flag[]): IsoDate | null {
  return flags.reduce<IsoDate | null>(
    (nearest, { deadline }) =>
      compareDates(deadline, nearest) < 0 ? deadline : nearest,
    null,
  );
}

/** Earlier first, and no date last. */
function compareDates(a: IsoDate | null, b: IsoDate | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b);
}
