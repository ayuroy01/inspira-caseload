"use client";

import { DateInput, Field, inputLook } from "@/components/ui/field";
import { MAX_DAYS_AHEAD } from "@/lib/config";
import { addDays } from "@/lib/dates";

/** Counts from today unless the counselor knows better. */
export function ArrivedField({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (day: string) => void;
}) {
  return (
    <Field label="When did it arrive?">
      <DateInput
        required
        min="2000-01-01"
        max={today}
        className={inputLook}
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
    </Field>
  );
}

/** Puts the next version on the student's list, so it can't be forgotten. */
export function NextDueField({
  value,
  today,
  onChange,
}: {
  value: string | null;
  today: string;
  onChange: (day: string) => void;
}) {
  return (
    <div>
      <Field label="Next version due (optional)">
        <DateInput
          // A day that has passed can stay as it was.
          min={value && value < today ? value : today}
          max={addDays(today, MAX_DAYS_AHEAD)}
          className={inputLook}
          value={value ?? ""}
          onChange={({ target }) => onChange(target.value)}
        />
      </Field>
      <p className="mt-1 text-soft">
        Adds a task, and ticks it off when the next version comes in. Clear the
        date if you don&apos;t want one.
      </p>
    </div>
  );
}
