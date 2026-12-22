"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Field, inputLook } from "@/components/ui/field";
import { MAX_NOTE_LENGTH } from "@/lib/config";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { reviewAction } from "./review-requests";

export function NoteForm({
  student,
  onDone,
}: {
  student: CaseloadEntry;
  onDone: () => void;
}) {
  const { run, isBusy } = useAction();
  const [note, setNote] = useState(student.review?.note ?? "");

  async function save() {
    const worked = await run(
      reviewAction(
        student,
        { note },
        `Note saved. ${student.firstName} is reviewed.`,
      ),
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
      <Field label="What do you want to remember?">
        <textarea
          required
          rows={4}
          maxLength={MAX_NOTE_LENGTH}
          className={inputLook}
          value={note}
          onChange={({ target }) => setNote(target.value)}
        />
      </Field>
      <Button type="submit" look="primary" className="w-full" disabled={isBusy}>
        Save and mark reviewed
      </Button>
    </form>
  );
}
