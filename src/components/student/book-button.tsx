"use client";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useSheet } from "@/components/ui/use-sheet";
import { BookSessionForm } from "@/components/week/book-session-form";
import type { SessionKind } from "@/generated/prisma/enums";

export function BookButton({
  student,
  today,
  kind,
  look,
}: {
  student: { id: string; firstName: string };
  today: string;
  kind: SessionKind;
  look: "primary" | "secondary";
}) {
  const { name: isOpen, show, close } = useSheet();

  return (
    <>
      <Button look={look} onClick={() => show(true)}>
        Book a session
      </Button>
      {isOpen && (
        <Sheet
          title={`Book a session with ${student.firstName}`}
          onClose={close}
        >
          <BookSessionForm
            student={student}
            today={today}
            kind={kind}
            onDone={close}
          />
        </Sheet>
      )}
    </>
  );
}
