"use client";

import { useAction, type Action } from "@/components/ui/action-provider";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/field";
import { shortDate } from "@/lib/words";
import type { CaseloadEntry, OpenTask } from "@/server/caseload/caseload";

/** What a student still owes. Each can be ticked off or given a new date. */
export function TaskList({
  student,
  today,
  onDone,
}: {
  student: Pick<CaseloadEntry, "openTasks">;
  today: string;
  /** Called after a change is saved, so the undo message can be seen. */
  onDone?: () => void;
}) {
  if (student.openTasks.length === 0) {
    return <p>Nothing outstanding.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {student.openTasks.map((task) => (
        <TaskItem key={task.id} task={task} today={today} onDone={onDone} />
      ))}
    </ul>
  );
}

/** Finished ones. Any can go back on the list if it turns out it isn't. */
export function DoneTasks({
  tasks,
}: {
  tasks: { id: string; title: string }[];
}) {
  const { run, isBusy } = useAction();
  const change = (id: string, isDone: boolean) => ({
    method: "PATCH" as const,
    path: `/api/tasks/${id}`,
    body: { isDone },
  });
  return (
    <ul className="divide-y divide-line">
      {tasks.map(({ id, title }) => (
        <li key={id} className="flex items-center justify-between gap-3 py-1">
          <span className="min-w-0 text-soft">{title}</span>
          <Button
            look="quiet"
            className="-mr-4 shrink-0"
            disabled={isBusy}
            aria-label={`Not done after all: ${title}`}
            onClick={() =>
              void run({
                request: change(id, false),
                done: `Back on the list: ${title}.`,
                undo: () => change(id, true),
              })
            }
          >
            Not done
          </Button>
        </li>
      ))}
    </ul>
  );
}

function TaskItem({
  task,
  today,
  onDone,
}: {
  task: OpenTask;
  today: string;
  onDone?: () => void;
}) {
  const { run, isBusy } = useAction();
  const path = `/api/tasks/${task.id}`;

  async function change(action: Action) {
    if (await run(action)) onDone?.();
  }

  function moveTo(dueOn: string) {
    void change({
      request: { method: "PATCH", path, body: { dueOn } },
      done: `New date: ${shortDate(dueOn, today)}.`,
      undo: () => ({ method: "PATCH", path, body: { dueOn: task.dueOn } }),
    });
  }

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="font-medium">{task.title}</p>
      <p className={task.isLate ? "text-now" : "text-soft"}>{task.dueLabel}</p>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <Button
          disabled={isBusy}
          aria-label={`Done: ${task.title}`}
          onClick={() =>
            void change({
              request: { method: "PATCH", path, body: { isDone: true } },
              done: "Task done.",
              undo: () => ({ method: "PATCH", path, body: { isDone: false } }),
            })
          }
        >
          Done
        </Button>
        <NewDate task={task} today={today} onChoose={moveTo} />
      </div>
    </li>
  );
}

function NewDate({
  task,
  today,
  onChoose,
}: {
  task: OpenTask;
  today: string;
  onChoose: (day: string) => void;
}) {
  const { isBusy } = useAction();
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const day = new FormData(event.currentTarget).get("day");
        if (typeof day === "string" && day) onChoose(day);
      }}
    >
      <DateInput
        name="day"
        required
        min={today}
        aria-label={`New date for ${task.title}`}
        className="min-h-11 rounded-lg border border-field bg-card px-3"
      />
      <Button type="submit" disabled={isBusy}>
        Move
      </Button>
    </form>
  );
}
