"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { TaskKind } from "@/generated/prisma/enums";
import { AddTaskForm } from "./add-task-form";

export function AddTaskButton({
  student,
  today,
  suggestion,
}: {
  student: { id: string; firstName: string };
  today: string;
  /** Fills in the form when we already know what's missing. */
  suggestion?: { kind: TaskKind; title: string };
}) {
  const { error } = useAction();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button
        aria-label={suggestion && `Add a task: ${suggestion.title}`}
        onClick={() => setIsOpen(true)}
      >
        Add a task
      </Button>
      {isOpen && (
        <Sheet
          title={`Add a task for ${student.firstName}`}
          onClose={close}
          error={error}
        >
          <AddTaskForm
            student={student}
            today={today}
            suggestion={suggestion}
            onDone={close}
          />
        </Sheet>
      )}
    </>
  );
}
