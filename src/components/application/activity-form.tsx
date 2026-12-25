"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook } from "@/components/ui/field";
import { AMCAS } from "@/lib/application/amcas";
import { MAX_ACTIVITY_LENGTH, MAX_TASK_LENGTH } from "@/lib/config";
import type { SaveActivity } from "@/lib/requests";
import { TextBox } from "./text-box";

const activityBody = ({
  title,
  hours,
  description,
  isMostMeaningful,
  meaning,
}: SaveActivity): SaveActivity => ({
  title,
  hours,
  description,
  isMostMeaningful,
  meaning,
});

export const EMPTY_ACTIVITY: SaveActivity = {
  title: "",
  hours: null,
  description: "",
  isMostMeaningful: false,
  meaning: "",
};

/** Adds an activity, or changes the one it's given. */
export function ActivityForm({
  studentId,
  start,
  id,
  onDone,
}: {
  studentId: string;
  start: SaveActivity;
  /** Missing when it hasn't been saved yet. */
  id?: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState(start);

  async function save() {
    const path = `/api/activities/${id}`;
    const worked = await run(
      id
        ? {
            request: { method: "PUT", path, body: activityBody(form) },
            done: "Activity saved.",
            undo: () => ({ method: "PUT", path, body: activityBody(start) }),
          }
        : {
            request: {
              method: "POST",
              path: `/api/students/${studentId}/activities`,
              body: activityBody(form),
            },
            done: "Activity added.",
            undo: (data) => ({
              method: "DELETE",
              path: `/api/activities/${(data as { id: string }).id}`,
            }),
          },
    );
    if (worked) onDone();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field label="Activity">
        <input
          type="text"
          required
          maxLength={MAX_TASK_LENGTH}
          className={inputLook}
          value={form.title}
          onChange={({ target }) => setForm({ ...form, title: target.value })}
        />
      </Field>
      <Field label="Total hours">
        <input
          type="number"
          min={0}
          className={inputLook}
          value={form.hours ?? ""}
          onChange={({ target }) =>
            setForm({
              ...form,
              hours: target.value ? Number(target.value) : null,
            })
          }
        />
      </Field>
      <TextBox
        label="Description"
        hint="Ask: what did you do, and who did it help?"
        rows={5}
        limit={AMCAS.activityDescription}
        maxLength={MAX_ACTIVITY_LENGTH}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
      />
      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          type="checkbox"
          className="size-5 accent-brand"
          checked={form.isMostMeaningful}
          onChange={({ target }) =>
            setForm({ ...form, isMostMeaningful: target.checked })
          }
        />
        One of the most meaningful (up to {AMCAS.mostMeaningful})
      </label>
      {form.isMostMeaningful && (
        <TextBox
          label="Why it mattered"
          hint="Ask: how did it change you?"
          rows={5}
          limit={AMCAS.mostMeaningfulReason}
          maxLength={MAX_ACTIVITY_LENGTH}
          value={form.meaning}
          onChange={(meaning) => setForm({ ...form, meaning })}
        />
      )}
      <Button type="submit" look="primary" className="w-full" disabled={isBusy}>
        Save
      </Button>
      {id && (
        <Button
          look="quiet"
          className="w-full"
          disabled={isBusy}
          onClick={async () => {
            const worked = await run({
              request: { method: "DELETE", path: `/api/activities/${id}` },
              done: "Activity removed.",
              undo: () => ({
                method: "POST",
                path: `/api/students/${studentId}/activities`,
                body: activityBody(start),
              }),
            });
            if (worked) onDone();
          }}
        >
          Remove this activity
        </Button>
      )}
    </form>
  );
}
