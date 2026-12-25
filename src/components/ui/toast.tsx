"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiRequest } from "@/lib/send";

export type Message = {
  text: string;
  isError?: boolean;
  undo?: ApiRequest;
};

const MESSAGE_SECONDS = 10;

/** What just happened, with a way to take it back. */
export function Toast({
  message,
  isBusy,
  onUndo,
  onDismiss,
}: {
  message: Message | null;
  isBusy: boolean;
  onUndo: (request: ApiRequest) => Promise<void>;
  onDismiss: () => void;
}) {
  // Never disappears while someone is on it, with a mouse or a keyboard.
  const [isHeld, setIsHeld] = useState(false);
  const cameFrom = useRef<HTMLElement | null>(null);
  const undo = message?.undo;
  const leavesByItself = message !== null && !message.isError && !isHeld;

  useEffect(() => {
    if (!leavesByItself) return;
    const timer = setTimeout(onDismiss, MESSAGE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [message, leavesByItself, onDismiss]);

  // The quick way there without a mouse. In a text box it undoes typing, and
  // behind an open sheet it could take away the student being written about.
  useEffect(() => {
    if (!undo || isBusy) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const { key, ctrlKey, metaKey, shiftKey, target } = event;
      if (key.toLowerCase() !== "z" || shiftKey || !(ctrlKey || metaKey)) {
        return;
      }
      const isElsewhere =
        target instanceof Element && target.closest("input, textarea, select");
      if (isElsewhere || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      void onUndo(undo);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, isBusy, onUndo]);

  function dismiss() {
    setIsHeld(false);
    onDismiss();
    if (cameFrom.current?.isConnected) cameFrom.current.focus();
  }

  return (
    // Always on the page, so screen readers announce what appears in it.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-4"
    >
      {message && (
        <div
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-line bg-toast py-2 pr-2 pl-5 text-white shadow-lg"
          onMouseEnter={() => setIsHeld(true)}
          onMouseLeave={() => setIsHeld(false)}
          onFocus={({ relatedTarget }) => {
            setIsHeld(true);
            if (relatedTarget instanceof HTMLElement) {
              cameFrom.current = relatedTarget;
            }
          }}
          onBlur={() => setIsHeld(false)}
        >
          <p className="py-2 wrap-anywhere">{message.text}</p>
          <div className="flex shrink-0">
            {/* The same button either way, so it keeps the keyboard's place. */}
            <MessageButton
              label={undo ? (message.isError ? "Try again" : "Undo") : "OK"}
              hint={undo ? "Control+Z Meta+Z" : undefined}
              isDisabled={undo !== undefined && isBusy}
              onClick={() => (undo ? void onUndo(undo) : dismiss())}
            />
            {undo && message.isError && (
              <MessageButton label="Close" onClick={dismiss} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MessageButton({
  label,
  hint,
  isDisabled = false,
  onClick,
}: {
  label: string;
  /** The keys that do the same, for screen readers. */
  hint?: string;
  isDisabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-disabled={isDisabled}
      aria-keyshortcuts={hint}
      className="min-h-11 rounded-lg px-4 font-semibold underline underline-offset-4 hover:bg-white/10 focus-visible:outline-white"
      onClick={() => {
        if (!isDisabled) onClick();
      }}
    >
      {label}
    </button>
  );
}
