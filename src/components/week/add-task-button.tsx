"use client";

import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { AddTaskForm } from "./add-task-form";

export function AddTaskButton({
  student,
  today,
}: {
  student: { id: string; firstName: string };
  today: string;
}) {
  const { error } = useAction();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Add a task</Button>
      {isOpen && (
        <Sheet
          title={`Add a task for ${student.firstName}`}
          onClose={close}
          error={error}
        >
          <AddTaskForm student={student} today={today} onDone={close} />
        </Sheet>
      )}
    </>
  );
}
