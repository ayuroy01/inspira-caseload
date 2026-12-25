"use client";

import { useState } from "react";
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
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Add a task</Button>
      {isOpen && (
        <Sheet title={`Add a task for ${student.firstName}`} onClose={close}>
          <AddTaskForm student={student} today={today} onDone={close} />
        </Sheet>
      )}
    </>
  );
}
