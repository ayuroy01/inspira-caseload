"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook, NumberInput, Select } from "@/components/ui/field";
import type { ActivityKind } from "@/generated/prisma/enums";
import {
  AMCAS,
  EXPERIENCE_TYPES,
  mayHaveHoursToCome,
} from "@/lib/application/amcas";
import {
  ACTIVITY_QUESTIONS,
  MOST_MEANINGFUL_HINT,
} from "@/lib/application/questions";
import { isWaitingAfter, suggestedDueDay } from "@/lib/application/turns";
import {
  MAX_FEEDBACK_LENGTH,
  MAX_LINE_LENGTH,
  MAX_TASK_LENGTH,
} from "@/lib/config";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type { Activity } from "@/lib/requests";
import { activityBody, NEW_ACTIVITY } from "./activity-body";
import { andNextDue, andTickedOff, tickedOff } from "./finished";
import { TextBox } from "./text-box";
import { ArrivedField, NextDueField } from "./turn-fields";

type Lines = "title" | "dates" | "organization" | "contact";

/** Adds an activity, or changes the one it's given. */
export function ActivityForm({
  studentId,
  today,
  saved,
  id,
  onDone,
}: {
  studentId: string;
  today: string;
  /** Missing when it hasn't been saved yet, just like the id. */
  saved?: Activity;
  id?: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const start = saved ?? NEW_ACTIVITY;
  const [form, setForm] = useState<
    Omit<Activity, "kind"> & { kind: ActivityKind | null }
  >(start);
  // These follow from what's typed, until the counselor says otherwise.
  const [chosenWaiting, setChosenWaiting] = useState<boolean | null>(null);
  const [chosenDue, setChosenDue] = useState<string | null>(null);

  const { kind } = form;
  const hasDescription = form.description.trim() !== "";
  const isWaiting =
    hasDescription && (chosenWaiting ?? isWaitingAfter(start, form));
  const receivedOn = form.receivedOn ?? today;
  const feedback = form.feedback.trim();
  const suggestedDue =
    start.nextDue ??
    (feedback !== start.feedback ? suggestedDueDay(today, null) : null);
  const isWithStudent = !isWaiting && feedback !== "";
  const nextDue = isWithStudent ? (chosenDue ?? suggestedDue) || null : null;

  async function save() {
    if (!kind) return;
    const path = `/api/activities/${id}`;
    const body = activityBody({
      ...form,
      kind,
      receivedOn: isWaiting ? receivedOn : null,
      nextDue,
    });
    const isNewDue = nextDue !== start.nextDue;
    const done = (words: string) =>
      andTickedOff(andNextDue(words, isNewDue ? nextDue : null, today));
    const worked = await run(
      saved
        ? {
            request: { method: "PUT", path, body },
            done: done("Activity saved."),
            undo: (data) => ({
              method: "PUT",
              path,
              body: { ...activityBody(saved), reopen: tickedOff(data) },
            }),
          }
        : {
            request: {
              method: "POST",
              path: `/api/students/${studentId}/activities`,
              body,
            },
            done: done("Activity added."),
            undo: (data) => ({
              method: "DELETE",
              path: `/api/activities/${(data as { id: string }).id}`,
            }),
          },
    );
    if (worked) onDone();
  }

  async function remove(activity: Activity) {
    const worked = await run({
      request: { method: "DELETE", path: `/api/activities/${id}` },
      done: "Activity removed.",
      undo: () => ({
        method: "POST",
        path: `/api/students/${studentId}/activities`,
        body: { ...activityBody(activity), reopen: [] },
      }),
    });
    if (worked) onDone();
  }

  const line = (name: Lines, label: string, isRequired = false) => (
    <Field label={label}>
      <input
        type="text"
        required={isRequired}
        maxLength={name === "title" ? MAX_TASK_LENGTH : MAX_LINE_LENGTH}
        className={inputLook}
        value={form[name]}
        onChange={({ target }) => setForm({ ...form, [name]: target.value })}
      />
    </Field>
  );

  return (
    <form
      className="gap-6 space-y-4 lg:grid lg:grid-cols-2 lg:space-y-0"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="space-y-4">
        {line("title", "Activity", true)}
        <Field label="Experience type in AMCAS">
          <Select
            name="kind"
            required
            value={kind ?? ""}
            onChange={({ target }) =>
              setForm({ ...form, kind: target.value as ActivityKind })
            }
          >
            <option value="" disabled>
              Choose one
            </option>
            {Object.entries(EXPERIENCE_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {line("organization", "Organization, city and country")}
        {line("dates", "Dates, such as Sep 2025 to May 2026")}
        {line("contact", "Contact: name, and phone or email")}
        <div className="grid grid-cols-2 items-end gap-3">
          <Field label="Hours done">
            <NumberInput
              min={0}
              value={form.hours}
              onChange={(hours) => setForm({ ...form, hours })}
            />
          </Field>
          {/* Stays while it has a number in it, so it isn't left behind. */}
          {(!kind || mayHaveHoursToCome(kind) || form.hoursToCome) && (
            <Field label="Hours still to come">
              <NumberInput
                min={0}
                value={form.hoursToCome}
                onChange={(hoursToCome) => setForm({ ...form, hoursToCome })}
              />
            </Field>
          )}
        </div>
        <TextBox
          label="Description"
          rows={8}
          limit={AMCAS.activityDescription}
          value={form.description}
          onChange={(description) => setForm({ ...form, description })}
        />
      </div>
      <div className="space-y-4">
        {kind && (
          <div className="rounded-lg bg-page p-4">
            <h3 className="font-medium">Worth asking the student</h3>
            <ul className="mt-1 list-disc pl-5">
              {ACTIVITY_QUESTIONS[kind].map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>
        )}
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
          onChange={(text) => setForm({ ...form, feedback: text })}
        />
        {hasDescription && (
          <Field label="Where is it now?">
            <Select
              name="turn"
              value={isWaiting ? "waiting" : "read"}
              onChange={({ target }) =>
                setChosenWaiting(target.value === "waiting")
              }
            >
              <option value="waiting">{ESSAY_STATUS_LABELS.TO_REVIEW}</option>
              <option value="read">You&apos;ve read it</option>
            </Select>
          </Field>
        )}
        {isWaiting && (
          <ArrivedField
            value={receivedOn}
            today={today}
            onChange={(day) => setForm({ ...form, receivedOn: day })}
          />
        )}
        {isWithStudent && (
          <NextDueField value={nextDue} today={today} onChange={setChosenDue} />
        )}
        <Button
          type="submit"
          look="primary"
          className="w-full"
          disabled={isBusy}
        >
          {isBusy ? "Saving…" : "Save"}
        </Button>
        {saved && (
          <Button
            look="quiet"
            className="w-full"
            disabled={isBusy}
            onClick={() => void remove(saved)}
          >
            Remove this activity
          </Button>
        )}
      </div>
    </form>
  );
}
