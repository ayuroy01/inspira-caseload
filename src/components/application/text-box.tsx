"use client";

import { useId } from "react";
import { Field, inputLook } from "@/components/ui/field";
import { charactersOver } from "@/lib/application/checks";
import { countOf } from "@/lib/words";

/** A big text field that counts characters the way AMCAS does. */
export function TextBox({
  label,
  hint,
  value,
  limit,
  maxLength,
  rows,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  /** Going over is shown, not blocked, so a long draft can still be saved. */
  limit: number | null;
  maxLength: number;
  rows: number;
  onChange: (value: string) => void;
}) {
  const id = useId();
  // Spaces at the ends aren't saved, so they don't count.
  const text = value.trim();
  const over = charactersOver(text, limit);
  const used = text.length.toLocaleString("en-US");
  return (
    <div>
      <Field label={label}>
        <textarea
          rows={rows}
          maxLength={maxLength}
          aria-describedby={id}
          className={inputLook}
          value={value}
          onChange={({ target }) => onChange(target.value)}
        />
      </Field>
      <p id={id} className={`mt-1 ${over > 0 ? "text-now" : "text-soft"}`}>
        {limit === null
          ? countOf(text.length, "character")
          : `${used} of ${limit.toLocaleString("en-US")} characters`}
        {over > 0 && `. ${countOf(over, "character")} too long`}
        {hint && `. ${hint}`}
      </p>
    </div>
  );
}
