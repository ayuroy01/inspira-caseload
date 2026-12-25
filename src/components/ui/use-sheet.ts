"use client";

import { useState } from "react";

/**
 * Which sheet is open, if any. `close` only closes the one it came with, so a
 * form that finishes saving late can't close another one opened since.
 */
export function useSheet<Name = true>() {
  const [open, setOpen] = useState<{ name: Name } | null>(null);
  return {
    name: open?.name ?? null,
    show: (name: Name) => setOpen({ name }),
    close: () => setOpen((current) => (current === open ? null : current)),
  };
}
