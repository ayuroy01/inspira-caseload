"use client";

import type { ReactNode } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useSheet } from "@/components/ui/use-sheet";

/** A button that opens a form in a sheet. */
export function EditButton({
  children,
  label,
  title,
  form,
}: {
  children: ReactNode;
  /** Read out instead of the button's words, when those repeat in a list. */
  label?: string;
  title: string;
  form: (close: () => void) => ReactNode;
}) {
  const { isBusy } = useAction();
  const { name: isOpen, show, close } = useSheet();

  return (
    <>
      <Button
        aria-label={label}
        // Right after saving, the page still has the old text for a moment.
        disabled={isBusy}
        onClick={() => show(true)}
      >
        {children}
      </Button>
      {isOpen && (
        <Sheet title={title} onClose={close} isWide asksBeforeClosing>
          {form(close)}
        </Sheet>
      )}
    </>
  );
}
