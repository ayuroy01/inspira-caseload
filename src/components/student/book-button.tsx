"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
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
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button look={look} onClick={() => setIsOpen(true)}>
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
