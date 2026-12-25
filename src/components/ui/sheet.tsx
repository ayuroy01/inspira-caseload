"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useAction } from "./action-provider";
import { Button } from "./button";

const scrollTo = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: "nearest" });

/**
 * Built on the browser's own dialog, which keeps keyboard focus inside,
 * closes on Escape and returns focus to the button that opened it.
 */
export function Sheet({
  title,
  onClose,
  isWide = false,
  asksBeforeClosing = false,
  children,
}: {
  title: string;
  onClose: () => void;
  isWide?: boolean;
  /** For long forms, where closing by accident would lose real work. */
  asksBeforeClosing?: boolean;
  children: ReactNode;
}) {
  const { error, clearError, isBusy } = useAction();
  const ref = useRef<HTMLDialogElement>(null);
  const hasChanges = useRef(false);
  const pressedOutside = useRef(false);
  const keepEditing = useRef<HTMLButtonElement>(null);
  const writingIn = useRef<Element | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const titleId = useId();

  // Closes before React removes it, or focus wouldn't return to the button.
  useLayoutEffect(() => {
    const dialog = ref.current;
    // What went wrong in an earlier sheet has nothing to do with this one.
    clearError();
    dialog?.showModal();
    return () => {
      dialog?.close();
      clearError();
    };
  }, [clearError]);

  const ask = useCallback(() => {
    // Already on screen when someone tries to close it a second time.
    if (keepEditing.current) return keepEditing.current.focus();
    writingIn.current = document.activeElement;
    setIsAsking(true);
  }, []);

  function goOn() {
    setIsAsking(false);
    if (writingIn.current instanceof HTMLElement) writingIn.current.focus();
  }

  // Leaving would lose the writing just the same: reloading, closing the tab,
  // or the browser's Back button. Browsers let a second Back through.
  useEffect(() => {
    if (!asksBeforeClosing) return;
    const onReload = (event: BeforeUnloadEvent) => {
      if (hasChanges.current) event.preventDefault();
    };
    const onBack = (event: NavigateEvent) => {
      if (!hasChanges.current || event.navigationType !== "traverse") return;
      if (!event.cancelable) return;
      event.preventDefault();
      ask();
    };
    // Missing in browsers from before 2026.
    const navigation = "navigation" in window ? window.navigation : null;
    window.addEventListener("beforeunload", onReload);
    navigation?.addEventListener("navigate", onBack);
    return () => {
      window.removeEventListener("beforeunload", onReload);
      navigation?.removeEventListener("navigate", onBack);
    };
  }, [asksBeforeClosing, ask]);

  function close() {
    if (!asksBeforeClosing || !hasChanges.current) {
      ref.current?.close();
    } else if (!isBusy) {
      ask();
    }
  }

  // Placed on <body>, so hiding the part of the page that opened it (turning
  // a tablet does that) can't leave an invisible sheet freezing the page.
  return createPortal(
    // Clicking the backdrop is a mouse shortcut; Escape and Close do the same.
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`sheet bg-card text-ink ${isWide ? "sheet-wide" : ""}`}
      onClose={() => {
        // While developing, React opens everything twice. Ignore the first.
        if (!ref.current?.open) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      // Browsers let a second Escape through whatever onCancel says.
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        close();
      }}
      // Selecting text and letting go outside isn't a click outside.
      onMouseDown={(event) => {
        pressedOutside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (event.target === ref.current && pressedOutside.current) close();
      }}
    >
      <div
        className="p-5 pb-8 sm:p-6"
        onChange={() => {
          hasChanges.current = true;
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="min-w-0 pt-1.5 text-xl font-semibold wrap-anywhere"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            className="-mr-2 min-h-11 rounded-lg px-3 font-medium text-soft hover:text-ink"
          >
            Close
          </button>
        </div>
        {isAsking && (
          <div role="alert" className="mt-3 rounded-lg bg-soon-tint p-4">
            <p className="font-medium">Close without saving your changes?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button ref={keepEditing} autoFocus onClick={goOn}>
                Keep editing
              </Button>
              <Button onClick={() => ref.current?.close()}>
                Close without saving
              </Button>
            </div>
          </div>
        )}
        {/* Shown here because the page behind an open sheet can't be reached,
            and scrolled to because a long form has its button at the bottom. */}
        {error && (
          <p
            ref={scrollTo}
            role="alert"
            className="mt-3 rounded-lg bg-now-tint p-3 text-now"
          >
            {error}
          </p>
        )}
        <div className="mt-4">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
