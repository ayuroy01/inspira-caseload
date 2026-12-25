"use client";

import Link from "next/link";
import { useAction } from "@/components/ui/action-provider";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { putBackAction } from "./review-requests";

/** One quiet line, for students who don't need anything right now. */
export function StudentRow({
  student,
  detail,
  canPutBack = false,
}: {
  student: CaseloadEntry;
  detail: string;
  canPutBack?: boolean;
}) {
  const { run, isBusy } = useAction();
  return (
    <li className="relative -mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-2 hover:bg-brand-tint">
      <div className="min-w-0">
        <Link
          href={`/students/${student.id}`}
          className="stretched-link font-medium underline-offset-4 hover:underline"
        >
          {student.name}
        </Link>
        <p className="break-words text-soft">{detail}</p>
      </div>
      {canPutBack && (
        <button
          type="button"
          disabled={isBusy}
          aria-label={`Put ${student.name} back on the list`}
          onClick={() => void run(putBackAction(student))}
          className="relative min-h-11 shrink-0 px-2 font-medium text-brand underline underline-offset-4"
        >
          Put back
        </button>
      )}
    </li>
  );
}
