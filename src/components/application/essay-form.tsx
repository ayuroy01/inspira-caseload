"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import {
  DateInput,
  Field,
  inputLook,
  NumberInput,
  Select,
} from "@/components/ui/field";
import type { EssayStatus } from "@/generated/prisma/enums";
import {
  MAX_DRAFT_LENGTH,
  MAX_FEEDBACK_LENGTH,
  MAX_TASK_LENGTH,
} from "@/lib/config";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type { SaveEssay } from "@/lib/requests";
import type { Application } from "@/server/caseload/application";
import { essayBody } from "./essay-body";
import { andTickedOff, reopenTasks } from "./finished";
import { TextBox } from "./text-box";
import { Feedback } from "./writing";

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
  saved: SaveEssay;
  /** What the form opens with, when that's something else. */
  start?: SaveEssay;
  /** Missing when it hasn't been saved yet. */
  id?: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState({
    ...start,
    // Counts from today unless the counselor knows better.
    receivedOn: start.receivedOn ?? today,
  });
  const lastDraft = form.earlierDrafts.at(-1);

  function changeDraft(draft: string) {
    let { status } = form;
    // Pasting the first words means a draft came in, and it needs reading.
    if (!start.draft && status !== "FINAL") {
      if (!form.draft.trim() && draft.trim()) status = "TO_REVIEW";
      if (!draft.trim()) status = start.status;
    }
    setForm({ ...form, draft, status });
  }

  function changeFeedback(feedback: string) {
    let { status } = form;
    const isNew = (text: string) => text.trim() !== start.feedback.trim();
    const before = isNew(form.feedback);
    const now = isNew(feedback);
    // Feedback on a waiting draft hands it back. Clearing it takes that back.
    if (!before && now && status === "TO_REVIEW") status = "DRAFTING";
    if (before && !now && status === "DRAFTING") status = start.status;
    setForm({ ...form, feedback, status });
  }

  async function save() {
    const path = `/api/essays/${id}`;
    const body = essayBody(form);
    const worked = await run(
      id
        ? {
            request: { method: "PUT", path, body },
            done: andTickedOff("Essay saved."),
            undo: (data) => [
              { method: "PUT", path, body: essayBody(saved) },
              ...reopenTasks(data),
            ],
          }
        : {
            request: {
              method: "POST",
              path: `/api/students/${studentId}/essays`,
              body,
            },
            done: andTickedOff("Essay added."),
            undo: (data) => [
              {
                method: "DELETE",
                path: `/api/essays/${(data as { id: string }).id}`,
              },
              ...reopenTasks(data),
            ],
          },
    );
    if (worked) onDone();
  }

  async function remove() {
    const worked = await run({
      request: { method: "DELETE", path: `/api/essays/${id}` },
      done: "Essay removed.",
      undo: () => ({
        method: "POST",
        path: `/api/students/${studentId}/essays`,
        body: essayBody(saved),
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
          onChange={changeDraft}
        />
      </div>
      <div className="space-y-4">
        {lastDraft && (
          <div className="rounded-lg bg-page p-4">
            <Feedback
              label={`What you said about draft ${lastDraft.number}`}
              text={lastDraft.feedback || "Nothing."}
            />
          </div>
        )}
        <TextBox
          label="Your feedback"
          rows={6}
          limit={MAX_FEEDBACK_LENGTH}
          value={form.feedback}
          onChange={changeFeedback}
        />
        <Field label="Where is it now?">
          <Select
            name="status"
            value={form.status}
            onChange={({ target }) =>
              setForm({ ...form, status: target.value as EssayStatus })
            }
          >
            {Object.entries(ESSAY_STATUS_LABELS).map(([status, label]) => (
              <option key={status} value={status}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {form.status === "TO_REVIEW" && (
          <Field label="When did it arrive?">
            <DateInput
              required
              min="2000-01-01"
              max={today}
              className={inputLook}
              value={form.receivedOn}
              onChange={({ target }) =>
                setForm({ ...form, receivedOn: target.value })
              }
            />
          </Field>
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
              {deadlines.map(({ id: deadlineId, label }) => (
                <option key={deadlineId} value={deadlineId}>
                  {label}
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
