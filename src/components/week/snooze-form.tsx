"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { addDays } from "@/lib/dates";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { reviewAction } from "./review-requests";

const CHOICES = [
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
];

export function SnoozeForm({
  student,
  today,
  onDone,
}: {
  student: CaseloadEntry;
  today: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();

  async function snooze(until: string) {
    const worked = await run(
      reviewAction(
        student,
        { snoozedUntil: until },
        `${student.firstName} is snoozed until ${shortDate(until, today)}.`,
      ),
    );
    if (worked) onDone();
  }

  return (
    <div className="space-y-4">
      <p>
        Hides {student.firstName} from your list. If something new becomes
        urgent, they come back early.
      </p>
      <div className="flex flex-col gap-2">
        {CHOICES.map(({ label, days }) => {
          const until = addDays(today, days);
          return (
            <Button
              key={days}
              disabled={isBusy}
              onClick={() => void snooze(until)}
            >
              {label}, until {shortDate(until, today)}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
