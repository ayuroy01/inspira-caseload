import Link from "next/link";
import type { Group } from "@/lib/priority/types";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";

const GROUPS: Record<Group, { label: string; look: string }> = {
  now: { label: "Needs you now", look: "bg-now-tint text-now" },
  soon: { label: "Keep an eye on", look: "bg-soon-tint text-soon" },
  "on-track": { label: "On track", look: "bg-brand-tint text-brand" },
};

export function StudentItem({
  student,
  today,
}: {
  student: CaseloadEntry;
  today: string;
}) {
  const group = GROUPS[student.group];
  const reason = student.flags[0]?.reason;
  return (
    <li className="py-3 break-words">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 className="min-w-0 text-lg font-semibold">
          <Link
            href={`/students/${student.id}`}
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
          >
            {student.name}
          </Link>
        </h2>
        <p
          className={`rounded-full px-3 py-1 text-sm font-medium ${group.look}`}
        >
          {group.label}
        </p>
      </div>
      <p className="text-soft">{student.stageLabel}</p>
      {reason && <p>{reason}</p>}
      <p className="text-soft">{student.lastSession}</p>
      <p className="text-soft">
        {student.nextSession
          ? `Next: ${student.nextSession}`
          : "Nothing booked"}
      </p>
      {student.snoozedUntil && (
        <p className="text-soft">
          Snoozed until {shortDate(student.snoozedUntil, today)}
        </p>
      )}
    </li>
  );
}
