"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook } from "@/components/ui/field";
import type { SessionKind } from "@/generated/prisma/enums";
import { addDays, fromIsoDate } from "@/lib/dates";
import { SESSION_LABELS } from "@/lib/labels";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry } from "@/server/caseload/caseload";

export function BookSessionForm({
  student,
  today,
  kind,
  onDone,
}: {
  student: Pick<CaseloadEntry, "id" | "firstName">;
  today: string;
  kind: SessionKind;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState({
    kind,
    day: nextWeekday(today),
    time: "14:00",
  });

  async function book() {
    const worked = await run({
      request: {
        method: "POST",
        path: `/api/students/${student.id}/sessions`,
        body: form,
      },
      done: `${SESSION_LABELS[form.kind]} booked with ${student.firstName} for ${shortDate(form.day, today)}.`,
      undo: (data) => ({
        method: "DELETE",
        path: `/api/sessions/${(data as { id: string }).id}`,
      }),
    });
    if (worked) onDone();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void book();
      }}
    >
      <Field label="What for">
        <select
          className={inputLook}
          value={form.kind}
          onChange={({ target }) =>
            setForm({ ...form, kind: target.value as SessionKind })
          }
        >
          {Object.entries(SESSION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day">
          <input
            type="date"
            required
            min={today}
            max={addDays(today, 365)}
            className={inputLook}
            value={form.day}
            onChange={({ target }) => setForm({ ...form, day: target.value })}
          />
        </Field>
        <Field label="Time (Eastern)">
          <input
            type="time"
            required
            className={inputLook}
            value={form.time}
            onChange={({ target }) => setForm({ ...form, time: target.value })}
          />
        </Field>
      </div>
      <p className="text-soft">
        This saves the session here. It doesn&apos;t message the student.
      </p>
      <Button type="submit" look="primary" className="w-full" disabled={isBusy}>
        Book it
      </Button>
    </form>
  );
}

function nextWeekday(today: string): string {
  let day = addDays(today, 1);
  while ([0, 6].includes(fromIsoDate(day).getUTCDay())) day = addDays(day, 1);
  return day;
}
