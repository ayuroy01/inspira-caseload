"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook, Select } from "@/components/ui/field";
import type { EssayStatus } from "@/generated/prisma/enums";
import {
  MAX_DRAFT_LENGTH,
  MAX_FEEDBACK_LENGTH,
  MAX_TASK_LENGTH,
} from "@/lib/config";
import { ESSAY_STATUS_LABELS } from "@/lib/labels";
import type { SaveEssay } from "@/lib/requests";
import type { EssayRecord } from "@/server/caseload/application";
import { TextBox } from "./text-box";

const essayBody = ({
  kind,
  title,
  maxLength,
  status,
  draft,
  feedback,
}: SaveEssay): SaveEssay => ({
  kind,
  title,
  maxLength,
  status,
  draft,
  feedback,
});

/** Adds an essay, or changes the one it's given. */
export function EssayForm({
  studentId,
  start,
  id,
  onDone,
}: {
  studentId: string;
  start: SaveEssay;
  /** Missing when it hasn't been saved yet. */
  id?: string;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [form, setForm] = useState(start);
  const isSchool = form.kind === "SCHOOL";

  async function save() {
    const path = `/api/essays/${id}`;
    const worked = await run(
      id
        ? {
            request: { method: "PUT", path, body: essayBody(form) },
            done: "Essay saved.",
            undo: () => ({ method: "PUT", path, body: essayBody(start) }),
          }
        : {
            request: {
              method: "POST",
              path: `/api/students/${studentId}/essays`,
              body: essayBody(form),
            },
            done: "Essay added.",
            undo: (data) => ({
              method: "DELETE",
              path: `/api/essays/${(data as { id: string }).id}`,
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
      {isSchool && (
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
            <input
              type="number"
              min={1}
              max={MAX_DRAFT_LENGTH}
              className={inputLook}
              value={form.maxLength ?? ""}
              onChange={({ target }) =>
                setForm({
                  ...form,
                  maxLength: target.value ? Number(target.value) : null,
                })
              }
            />
          </Field>
        </>
      )}
      <TextBox
        label="Draft"
        rows={10}
        limit={form.maxLength}
        maxLength={MAX_DRAFT_LENGTH}
        value={form.draft}
        onChange={(draft) => setForm({ ...form, draft })}
      />
      <TextBox
        label="Your feedback"
        rows={3}
        limit={MAX_FEEDBACK_LENGTH}
        maxLength={MAX_FEEDBACK_LENGTH}
        value={form.feedback}
        onChange={(feedback) => setForm({ ...form, feedback })}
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
      <p className="text-soft">
        This saves here. It doesn&apos;t message the student.
      </p>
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
              request: { method: "DELETE", path: `/api/essays/${id}` },
              done: "Essay removed.",
              undo: () => ({
                method: "POST",
                path: `/api/students/${studentId}/essays`,
                body: essayBody(start),
              }),
            });
            if (worked) onDone();
          }}
        >
          Remove this essay
        </Button>
      )}
    </form>
  );
}

export const newEssay = (
  kind: EssayRecord["kind"],
  title: string,
  maxLength: number | null,
): SaveEssay => ({
  kind,
  title,
  maxLength,
  status: "DRAFTING",
  draft: "",
  feedback: "",
});
