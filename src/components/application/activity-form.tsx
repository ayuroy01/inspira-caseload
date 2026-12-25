"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook, NumberInput, Select } from "@/components/ui/field";
import type { ActivityKind } from "@/generated/prisma/enums";
import { AMCAS } from "@/lib/application/amcas";
import {
  ACTIVITY_QUESTIONS,
  ALSO_NEEDED,
  MOST_MEANINGFUL_HINT,
} from "@/lib/application/questions";
import { MAX_FEEDBACK_LENGTH, MAX_TASK_LENGTH } from "@/lib/config";
import { ACTIVITY_LABELS } from "@/lib/labels";
import type { SaveActivity } from "@/lib/requests";
import { TextBox } from "./text-box";

const activityBody = ({
  kind,
  title,
  hours,
  description,
  isMostMeaningful,
  meaning,
  feedback,
}: SaveActivity): SaveActivity => ({
  kind,
  title,
  hours,
  description,
  isMostMeaningful,
  meaning,
  feedback,
});

export const EMPTY_ACTIVITY: SaveActivity = {
  kind: "OTHER",
  title: "",
  hours: null,
  description: "",
  isMostMeaningful: false,
  meaning: "",
  feedback: "",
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
      className="gap-6 space-y-4 lg:grid lg:grid-cols-2 lg:space-y-0"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="space-y-4">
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
        <Field label="What kind?">
          <Select
            name="kind"
            value={form.kind}
            onChange={({ target }) =>
              setForm({ ...form, kind: target.value as ActivityKind })
            }
          >
            {Object.entries(ACTIVITY_LABELS).map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Total hours">
          <NumberInput
            min={0}
            value={form.hours}
            onChange={(hours) => setForm({ ...form, hours })}
          />
        </Field>
        <TextBox
          label="Description"
          rows={6}
          limit={AMCAS.activityDescription}
          value={form.description}
          onChange={(description) => setForm({ ...form, description })}
        />
      </div>
      <div className="space-y-4">
        <div className="rounded-lg bg-page p-4">
          <h3 className="font-medium">Worth asking the student</h3>
          <ul className="mt-1 list-disc pl-5">
            {ACTIVITY_QUESTIONS[form.kind].map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <h3 className="mt-3 font-medium">AMCAS asks for this too</h3>
          <p className="mt-1">{ALSO_NEEDED}</p>
        </div>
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
        {/* Stays while it has words in it, so none are hidden and forgotten. */}
        {(form.isMostMeaningful || form.meaning) && (
          <div>
            <TextBox
              label="Why it mattered"
              rows={6}
              limit={AMCAS.mostMeaningfulReason}
              value={form.meaning}
              onChange={(meaning) => setForm({ ...form, meaning })}
            />
            <p className="mt-1 text-soft">{MOST_MEANINGFUL_HINT}</p>
          </div>
        )}
        <TextBox
          label="Your feedback"
          rows={3}
          limit={MAX_FEEDBACK_LENGTH}
          value={form.feedback}
          onChange={(feedback) => setForm({ ...form, feedback })}
        />
        <Button
          type="submit"
          look="primary"
          className="w-full"
          disabled={isBusy}
        >
          {isBusy ? "Saving…" : "Save"}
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
      </div>
    </form>
  );
}
