"use client";

import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/components/ui/action-provider";
import { Button, buttonLook } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { NextStep } from "@/lib/priority/types";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { BookSessionForm } from "./book-session-form";
import { NoteForm } from "./note-form";
import { reviewAction } from "./review-requests";
import { SnoozeForm } from "./snooze-form";
import { TaskList } from "./task-list";

type View = "menu" | "book" | "tasks" | "note" | "snooze";

/** The suggested step, a one-tap "reviewed", and everything else under More. */
export function StudentActions({
  student,
  today,
}: {
  student: CaseloadEntry;
  today: string;
}) {
  const { run, isBusy, error } = useAction();
  const [view, setView] = useState<View | null>(null);
  const close = () => setView(null);
  const step = student.flags[0]?.nextStep;

  return (
    <div className="flex flex-col gap-2 sm:w-56 sm:shrink-0">
      {step && (
        <NextStepButton step={step} studentId={student.id} onOpen={setView} />
      )}
      <div className="flex gap-2">
        <Button
          className="grow px-2"
          disabled={isBusy}
          aria-label={`Mark reviewed: ${student.name}`}
          onClick={() =>
            void run(
              reviewAction(student, {}, `${student.firstName} is reviewed.`),
            )
          }
        >
          Mark reviewed
        </Button>
        <Button
          aria-label={`More for ${student.name}`}
          onClick={() => setView("menu")}
        >
          More
        </Button>
      </div>

      {view && (
        <Sheet title={sheetTitle(view, student)} onClose={close} error={error}>
          {view === "menu" && (
            <Menu onChoose={setView} studentId={student.id} />
          )}
          {view === "book" && (
            <BookSessionForm
              student={student}
              today={today}
              kind={
                step?.action === "book-session" ? step.sessionKind : "CHECK_IN"
              }
              onDone={close}
            />
          )}
          {view === "tasks" && (
            <TaskList student={student} today={today} onDone={close} />
          )}
          {view === "note" && <NoteForm student={student} onDone={close} />}
          {view === "snooze" && (
            <SnoozeForm student={student} today={today} onDone={close} />
          )}
        </Sheet>
      )}
    </div>
  );
}

function sheetTitle(view: View, { name, firstName }: CaseloadEntry): string {
  switch (view) {
    case "menu":
      return name;
    case "book":
      return `Book a session with ${firstName}`;
    case "tasks":
      return `What ${firstName} owes you`;
    case "note":
      return `Note about ${firstName}`;
    case "snooze":
      return `Snooze ${firstName}`;
  }
}

function NextStepButton({
  step,
  studentId,
  onOpen,
}: {
  step: NextStep;
  studentId: string;
  onOpen: (view: View) => void;
}) {
  if (step.action === "open-student") {
    return (
      <Link
        href={`/students/${studentId}#${step.section}`}
        className={buttonLook("primary")}
      >
        {step.label}
      </Link>
    );
  }
  return (
    <Button
      look="primary"
      onClick={() => onOpen(step.action === "book-session" ? "book" : "tasks")}
    >
      {step.label}
    </Button>
  );
}

function Menu({
  studentId,
  onChoose,
}: {
  studentId: string;
  onChoose: (view: View) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Button onClick={() => onChoose("book")}>Book a session</Button>
      <Button onClick={() => onChoose("tasks")}>Tasks they owe you</Button>
      <Button onClick={() => onChoose("note")}>Add a note</Button>
      <Button onClick={() => onChoose("snooze")}>Snooze</Button>
      <Link href={`/students/${studentId}`} className={buttonLook("quiet")}>
        See everything
      </Link>
    </div>
  );
}
