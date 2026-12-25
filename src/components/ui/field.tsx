"use client";

import type { ComponentProps, MouseEvent, ReactNode } from "react";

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
    <label className="block font-medium" onClick={openFromLabel}>
      {label}
      {children}
    </label>
  );
}

/** The browser's own menu, with an arrow that keeps clear of the border. */
export function Select({ className = "", ...rest }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select
        className={`${inputLook} cursor-pointer appearance-none truncate pr-11 ${className}`}
        {...rest}
      />
      {/* Clicks pass through the arrow to the menu under it. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m5 9 7 7 7-7" />
      </svg>
    </span>
  );
}

/** A whole number, or null while the box is empty. */
export function NumberInput({
  value,
  onChange,
  ...rest
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      type="number"
      className={inputLook}
      value={value ?? ""}
      onChange={({ target }) =>
        onChange(target.value ? Number(target.value) : null)
      }
      // Browsers change the number when you scroll over a selected box.
      onWheel={({ currentTarget }) => currentTarget.blur()}
      {...rest}
    />
  );
}

/** Opens its calendar from anywhere in the box, not only from the icon. */
export function DateInput({
  className = "",
  ...rest
}: ComponentProps<"input">) {
  return (
    <input
      type="date"
      className={`cursor-pointer ${className}`}
      onClick={({ currentTarget }) => openPicker(currentTarget)}
      {...rest}
    />
  );
}

/** Clicking a label only selects its menu. This opens it as well. */
function openFromLabel({
  target,
  currentTarget,
}: MouseEvent<HTMLLabelElement>) {
  const { control } = currentTarget;
  // The menu itself was clicked, and opens on its own.
  if (!(control instanceof HTMLSelectElement) || target === control) return;
  openPicker(control);
}

function openPicker(control: HTMLSelectElement | HTMLInputElement) {
  // Older browsers can't do this. There the icon and the menu still work.
  if ("showPicker" in control) control.showPicker();
}
