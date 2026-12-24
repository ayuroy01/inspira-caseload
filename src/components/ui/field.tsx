import type { ReactNode } from "react";

export const inputLook =
  "mt-1 block min-h-11 w-full rounded-lg border border-field bg-card px-3 py-2 text-base text-ink";

/** A visible label tied to its input. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block font-medium">
      {label}
      {children}
    </label>
  );
}
