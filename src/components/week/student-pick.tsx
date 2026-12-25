import type { CaseloadEntry } from "@/server/caseload/caseload";

/** One line of the wide-screen list. Choosing it opens the student beside it. */
export function StudentPick({
  student,
  isSelected,
  onChoose,
}: {
  student: CaseloadEntry;
  isSelected: boolean;
  onChoose: () => void;
}) {
  const isNow = student.group === "now";
  return (
    <li>
      <button
        type="button"
        aria-current={isSelected ? "true" : undefined}
        onClick={onChoose}
        className={`grid w-full wrap-anywhere grid-cols-[9rem_minmax(0,1fr)] items-center gap-x-4 px-4 py-2 text-left -outline-offset-3 not-aria-current:hover:bg-page aria-current:bg-brand-tint aria-current:shadow-[inset_5px_0_0_var(--color-brand)] xl:grid-cols-[11rem_minmax(0,1fr)] 2xl:grid-cols-[11rem_minmax(0,1fr)_10rem] ${isNow ? "min-h-13" : "min-h-11"}`}
      >
        <span className={isNow ? "font-bold" : ""}>{student.name}</span>{" "}
        <span className={isNow ? "font-semibold text-now" : ""}>
          {student.movedUpBySeveral
            ? "Several smaller things at once"
            : student.flags[0]?.reason}
        </span>{" "}
        <span className="hidden text-soft 2xl:block">{student.stageLabel}</span>
      </button>
    </li>
  );
}
