"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook, NumberInput, Select } from "@/components/ui/field";
import type { EssayStatus } from "@/generated/prisma/enums";
import { statusAfter, suggestedDueDay } from "@/lib/application/turns";
import {
  MAX_DRAFT_LENGTH,
  MAX_FEEDBACK_LENGTH,
  MAX_TASK_LENGTH,
} from "@/lib/config";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type { Essay } from "@/lib/requests";
import type { Application } from "@/server/caseload/application";
import { essayBody } from "./essay-body";
import { andNextDue, andTickedOff, tickedOff } from "./finished";
import { TextBox } from "./text-box";
import { ArrivedField, NextDueField } from "./turn-fields";
import { WhatChanged } from "./what-changed";
import { Feedback, Writing } from "./writing";

/** Adds an essay, or changes the one it's given. */
export function EssayForm({
  studentId,
  deadlines,
  today,
  saved,
  start = saved,
  id,
  onDone,
}: {
  studentId: string;
  deadlines: Application["deadlines"];
  today: string;
  /** What undo goes back to. */
  saved: Essay;
  /** What the form opens with, when that's something else. */
  start?: Essay;
  /** Missing when it hasn't been saved yet. */
  id?: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState(start);
  // These follow from what's typed, until the counselor says otherwise.
  const [chosenStatus, setChosenStatus] = useState<EssayStatus | null>(null);
  const [chosenDue, setChosenDue] = useState<string | null>(null);

  const status = chosenStatus ?? statusAfter(start, form);
  const receivedOn = form.receivedOn ?? today;
  const feedback = form.feedback.trim();
  const deadline = deadlines.find((entry) => entry.id === form.deadlineId);
  const suggestedDue =
    start.nextDue ??
    (feedback && feedback !== start.feedback
      ? suggestedDueDay(today, deadline?.dueOn ?? null)
      : null);
  const isWithStudent = status === "DRAFTING" && form.draft.trim() !== "";
  const nextDue = isWithStudent ? (chosenDue ?? suggestedDue) || null : null;
  const lastDraft = form.earlierDrafts.at(-1);

  async function save() {
    const path = `/api/essays/${id}`;
    const body = essayBody({
      ...form,
      status,
      receivedOn: status === "TO_REVIEW" ? receivedOn : null,
      nextDue,
    });
    const isNewDue = nextDue !== saved.nextDue;
    const done = (words: string) =>
      andTickedOff(andNextDue(words, isNewDue ? nextDue : null, today));
    const worked = await run(
      id
        ? {
            request: { method: "PUT", path, body },
            done: done("Essay saved."),
            undo: (data) => ({
              method: "PUT",
              path,
              body: { ...essayBody(saved), reopen: tickedOff(data) },
            }),
          }
        : {
            request: {
              method: "POST",
              path: `/api/students/${studentId}/essays`,
              body,
            },
            done: done("Essay added."),
            undo: (data) => ({
              method: "DELETE",
              path: `/api/essays/${(data as { id: string }).id}`,
              body: { reopen: tickedOff(data) },
            }),
          },
    );
    if (worked) onDone();
  }

  async function remove() {
    const worked = await run({
      request: {
        method: "DELETE",
        path: `/api/essays/${id}`,
        body: { reopen: [] },
      },
      done: "Essay removed.",
      undo: () => ({
        method: "POST",
        path: `/api/students/${studentId}/essays`,
        body: { ...essayBody(saved), reopen: [] },
      }),
    });
    if (worked) onDone();
  }

  return (
    <form
      // On wide screens the draft stays beside the feedback about it.
      className="gap-6 space-y-4 lg:grid lg:grid-cols-2 lg:space-y-0"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="space-y-4">
        {form.kind === "SCHOOL" && (
          <>
            <Field label="School and question">
              <input
                type="text"
                required
                maxLength={MAX_TASK_LENGTH}
                className={inputLook}
                value={form.title}
                onChange={({ target }) =>
                  setForm({ ...form, title: target.value })
                }
              />
            </Field>
            <Field label="Character limit (optional)">
              <NumberInput
                min={1}
                max={MAX_DRAFT_LENGTH}
                value={form.maxLength}
                onChange={(maxLength) => setForm({ ...form, maxLength })}
              />
            </Field>
          </>
        )}
        <TextBox
          label="Draft"
          rows={18}
          // Without it, the last draft would be put away for nothing.
          isRequired={start !== saved}
          limit={form.maxLength}
          value={form.draft}
          onChange={(draft) => setForm({ ...form, draft })}
        />
      </div>
      <div className="space-y-4">
        {lastDraft && (
          <div className="rounded-lg bg-page p-4">
            <Feedback
              label={`What you said about draft ${lastDraft.number}`}
              text={lastDraft.feedback || "Nothing."}
            />
            <Writing summary={`Read draft ${lastDraft.number}`}>
              <p className="whitespace-pre-line">{lastDraft.draft}</p>
            </Writing>
            {form.draft.trim() && (
              <WhatChanged
                since={`draft ${lastDraft.number}`}
                before={lastDraft.draft}
                after={form.draft}
              />
            )}
          </div>
        )}
        <TextBox
          label="Your feedback"
          rows={6}
          limit={MAX_FEEDBACK_LENGTH}
          value={form.feedback}
          onChange={(text) => setForm({ ...form, feedback: text })}
        />
        <Field label="Where is it now?">
          <Select
            name="status"
            value={status}
            onChange={({ target }) =>
              setChosenStatus(target.value as EssayStatus)
            }
          >
            {Object.entries(ESSAY_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {status === "TO_REVIEW" && (
          <ArrivedField
            value={receivedOn}
            today={today}
            onChange={(day) => setForm({ ...form, receivedOn: day })}
          />
        )}
        {isWithStudent && (
          <NextDueField value={nextDue} today={today} onChange={setChosenDue} />
        )}
        {deadlines.length > 0 && (
          <Field label="Which deadline is it for?">
            <Select
              name="deadline"
              value={form.deadlineId ?? ""}
              onChange={({ target }) =>
                setForm({ ...form, deadlineId: target.value || null })
              }
            >
              <option value="">None, or not known yet</option>
              {deadlines.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <p className="text-soft">
          This saves here. It doesn&apos;t message the student.
        </p>
        <Button
          type="submit"
          look="primary"
          className="w-full"
          disabled={isBusy}
        >
          {isBusy ? "Saving…" : "Save"}
        </Button>
        {id && start === saved && (
          <Button
            look="quiet"
            className="w-full"
            disabled={isBusy}
            onClick={() => void remove()}
          >
            Remove this essay
          </Button>
        )}
      </div>
    </form>
  );
}
