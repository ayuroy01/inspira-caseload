"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { DateInput, Field, inputLook } from "@/components/ui/field";
import type { TaskKind } from "@/generated/prisma/enums";
import { MAX_TASK_LENGTH } from "@/lib/config";
import { addDays } from "@/lib/dates";

/** Asks a student for something, with or without a date. */
export function AddTaskForm({
  student,
  today,
  suggestion,
  onDone,
}: {
  student: { id: string; firstName: string };
  today: string;
  suggestion?: { kind: TaskKind; title: string };
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState({
    title: suggestion?.title ?? "",
    dueOn: "",
  });

  async function add() {
    const worked = await run({
      request: {
        method: "POST",
        path: `/api/students/${student.id}/tasks`,
        body: {
          kind: suggestion?.kind,
          title: form.title,
          dueOn: form.dueOn || null,
        },
      },
      done: `Task added for ${student.firstName}.`,
      undo: (data) => ({
        method: "DELETE",
        path: `/api/tasks/${(data as { id: string }).id}`,
      }),
    });
    if (worked) onDone();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <Field label={`What does ${student.firstName} need to do?`}>
        <input
          type="text"
          required
          maxLength={MAX_TASK_LENGTH}
          className={inputLook}
          value={form.title}
          onChange={({ target }) => setForm({ ...form, title: target.value })}
        />
      </Field>
      <Field label="Due (optional)">
        <DateInput
          min={today}
          max={addDays(today, 365)}
          className={inputLook}
          value={form.dueOn}
          onChange={({ target }) => setForm({ ...form, dueOn: target.value })}
        />
      </Field>
      <p className="text-soft">
        This saves the task here. It doesn&apos;t message the student.
      </p>
      <Button type="submit" look="primary" className="w-full" disabled={isBusy}>
        Add it
      </Button>
    </form>
  );
}
