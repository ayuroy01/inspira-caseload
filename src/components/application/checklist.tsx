import { AddTaskButton } from "@/components/week/add-task-button";
import type { Check } from "@/lib/application/checks";

const STATES = {
  done: { word: "Ready", look: "bg-ok-tint text-ok" },
  todo: { word: "To do", look: "bg-soon-tint text-soon" },
  unknown: { word: "Not known", look: "bg-page text-soft" },
} as const;

export function Checklist({
  checks,
  student,
  today,
}: {
  checks: Check[];
  student: { id: string; firstName: string };
  today: string;
}) {
  return (
    <ul className="divide-y divide-line">
      {checks.map(({ label, state, detail, missingTask }, index) => (
        <li
          // Two essays can share a name.
          key={`${index}-${label}`}
          className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            <p className="font-medium">{label}</p>
            <p className="text-soft">{detail}</p>
            {missingTask && (
              <div className="mt-2">
                <AddTaskButton
                  student={student}
                  today={today}
                  suggestion={missingTask}
                />
              </div>
            )}
          </div>
          {/* Said in words, so it never depends on color alone. */}
          <span
            className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-semibold ${STATES[state].look}`}
          >
            {STATES[state].word}
          </span>
        </li>
      ))}
    </ul>
  );
}
