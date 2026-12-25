"use client";

import Link from "next/link";
import { useAction } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { buttonLook } from "@/components/ui/button-look";
import { Sheet } from "@/components/ui/sheet";
import { useSheet } from "@/components/ui/use-sheet";
import type { NextStep } from "@/lib/priority/types";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { AddTaskForm } from "./add-task-form";
import { BookSessionForm } from "./book-session-form";
import { NoteForm } from "./note-form";
import { reviewAction } from "./review-requests";
import { SnoozeForm } from "./snooze-form";
import { stepHref } from "./step-href";
import { TaskList } from "./task-list";

type View = "menu" | "book" | "tasks" | "add-task" | "note" | "snooze";

/**
 * The suggested step, a one-tap "reviewed", and everything else: under More on
 * a card, laid out in full in the panel.
 */
export function StudentActions({
  student,
  today,
  inPanel = false,
  isFilled = true,
}: {
  student: CaseloadEntry;
  today: string;
  inPanel?: boolean;
  /** Only one button on screen is filled, so the rest are outlined. */
  isFilled?: boolean;
}) {
  const { run, isBusy } = useAction();
  const { name: view, show: setView, close } = useSheet<View>();
  const step = student.flags[0]?.nextStep;

  const nextStep = step && (
    <NextStepButton
      step={step}
      look={isFilled ? "primary" : "outline"}
      studentId={student.id}
      onOpen={setView}
    />
  );
  const markReviewed = (
    <Button
      className={inPanel ? "" : "grow px-2"}
      disabled={isBusy}
      aria-label={`Mark reviewed: ${student.name}`}
      onClick={() =>
        void run(reviewAction(student, {}, `${student.firstName} is reviewed.`))
      }
    >
      Mark reviewed
    </Button>
  );

  return (
    <div
      className={
        inPanel ? "space-y-2" : "flex flex-col gap-2 sm:w-56 sm:shrink-0"
      }
    >
      {inPanel ? (
        <>
          <div className="flex flex-wrap gap-2">
            {nextStep}
            {markReviewed}
          </div>
          {/* Pulled left so the first word lines up with the buttons above. */}
          <div className="-ml-3 flex flex-wrap">
            <Menu onChoose={setView} studentId={student.id} look="quiet" />
          </div>
        </>
      ) : (
        <>
          {nextStep}
          <div className="flex gap-2">
            {markReviewed}
            <Button
              aria-label={`More for ${student.name}`}
              disabled={isBusy}
              onClick={() => setView("menu")}
            >
              More
            </Button>
          </div>
        </>
      )}

      {view && (
        <Sheet
          title={sheetTitle(view, student)}
          onClose={close}
          asksBeforeClosing={view === "note"}
        >
          {view === "menu" && (
            <div className="flex flex-col gap-2">
              <Menu onChoose={setView} studentId={student.id} />
            </div>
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
          {view === "add-task" && (
            <AddTaskForm student={student} today={today} onDone={close} />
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
    case "add-task":
      return `Add a task for ${firstName}`;
    case "note":
      return `Note about ${firstName}`;
    case "snooze":
      return `Snooze ${firstName}`;
  }
}

function NextStepButton({
  step,
  look,
  studentId,
  onOpen,
}: {
  step: NextStep;
  look: "primary" | "outline";
  studentId: string;
  onOpen: (view: View) => void;
}) {
  const { isBusy } = useAction();
  const href = stepHref(step, studentId);
  if (href) {
    return (
      <Link href={href} className={buttonLook(look)}>
        {step.label}
      </Link>
    );
  }
  return (
    <Button
      look={look}
      disabled={isBusy}
      onClick={() => onOpen(step.action === "book-session" ? "book" : "tasks")}
    >
      {step.label}
    </Button>
  );
}

function Menu({
  studentId,
  onChoose,
  look = "secondary",
}: {
  studentId: string;
  onChoose: (view: View) => void;
  look?: "secondary" | "quiet";
}) {
  const { isBusy } = useAction();
  const choose = (view: View, label: string) => (
    <Button
      look={look}
      // The save may be about to take this student off the screen.
      disabled={isBusy}
      className={look === "quiet" ? "px-3" : ""}
      onClick={() => onChoose(view)}
    >
      {label}
    </Button>
  );
  return (
    <>
      {choose("book", "Book a session")}
      {choose("tasks", "Tasks they owe you")}
      {/* The panel has this beside the tasks it lists. */}
      {look !== "quiet" && choose("add-task", "Add a task")}
      {choose("note", "Add a note")}
      {choose("snooze", "Snooze")}
      <Link
        href={`/students/${studentId}`}
        className={`${buttonLook("quiet")} ${look === "quiet" ? "px-3" : ""}`}
      >
        See everything
      </Link>
    </>
  );
}
