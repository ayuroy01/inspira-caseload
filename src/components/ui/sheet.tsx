"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Built on the browser's own dialog, which keeps keyboard focus inside,
 * closes on Escape and returns focus to the button that opened it.
 */
export function Sheet({
  title,
  onClose,
  error,
  staysOnOutsideClick = false,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Shown here because the page behind an open sheet can't be reached. */
  error?: string | null;
  /** For long forms. Escape and Close still work. */
  staysOnOutsideClick?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Placed on <body>, so hiding the part of the page that opened it (turning
  // a tablet does that) can't leave an invisible sheet freezing the page.
  return createPortal(
    // Clicking the backdrop is a mouse shortcut; Escape and Close do the same.
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="sheet bg-card text-ink"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current && !staysOnOutsideClick) onClose();
      }}
    >
      <div className="p-5 pb-8 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="pt-1.5 text-xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 min-h-11 rounded-lg px-3 font-medium text-soft hover:text-ink"
          >
            Close
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-now-tint p-3 text-now">
            {error}
          </p>
        )}
        <div className="mt-4">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
