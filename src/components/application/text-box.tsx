"use client";

import { useId } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Field, inputLook } from "@/components/ui/field";
import { charactersOver, lengthOf } from "@/lib/application/checks";
import { countOf } from "@/lib/words";

/** A big text field that counts characters the way AMCAS does. */
export function TextBox({
  label,
  value,
  limit,
  rows,
  isRequired = false,
  onChange,
}: {
  label: string;
  value: string;
  /** Going over is shown, never cut off, so no pasted words get lost. */
  limit: number | null;
  rows: number;
  isRequired?: boolean;
  onChange: (value: string) => void;
}) {
  const { isBusy } = useAction();
  const id = useId();
  // Spaces at the ends aren't saved, so they don't count.
  const text = value.trim();
  const over = charactersOver(text, limit);
  return (
    <div>
      <Field label={label}>
        <textarea
          rows={rows}
          required={isRequired}
          // Words typed while it's saving wouldn't be part of what's saved.
          readOnly={isBusy}
          aria-describedby={id}
          className={inputLook}
          value={value}
          onChange={({ target }) => onChange(target.value)}
        />
      </Field>
      <p id={id} className={`mt-1 ${over > 0 ? "text-now" : "text-soft"}`}>
        {lengthOf(text, limit)}
        {over > 0 && `. ${countOf(over, "character")} too long`}
      </p>
    </div>
  );
}
