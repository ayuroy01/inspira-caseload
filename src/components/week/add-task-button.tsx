"use client";

import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useSheet } from "@/components/ui/use-sheet";
import { AddTaskForm } from "./add-task-form";

export function AddTaskButton({
  student,
  today,
}: {
  student: { id: string; firstName: string };
  today: string;
}) {
  const { isBusy } = useAction();
  const { name: isOpen, show, close } = useSheet();

  return (
    <>
      <Button disabled={isBusy} onClick={() => show(true)}>
        Add a task
      </Button>
      {isOpen && (
        <Sheet title={`Add a task for ${student.firstName}`} onClose={close}>
          <AddTaskForm student={student} today={today} onDone={close} />
        </Sheet>
      )}
    </>
  );
}
