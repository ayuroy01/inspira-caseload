"use client";

import { useEffect, useRef, useState } from "react";
import type { CaseloadEntry } from "@/server/caseload/caseload";
import { Section } from "./section";
import { StudentCard } from "./student-card";
import { StudentPanel } from "./student-panel";
import { StudentPick } from "./student-pick";

/**
 * The students still waiting. Cards on small screens. From lg, a list beside
 * a panel showing one of them. CSS alone decides which of the two is seen.
 */
export function WeekColumns({
  now,
  soon,
  today,
}: {
  now: CaseloadEntry[];
  soon: CaseloadEntry[];
  today: string;
}) {
  const waiting = [...now, ...soon];
  const [chosenId, setChosenId] = useState(waiting[0]?.id);
  const [leftId, setLeftId] = useState<string>();
  const find = (wanted?: string) => waiting.find(({ id }) => id === wanted);
  // A save can change the order, but never who is on screen. Once that student
  // leaves the list the most urgent one takes over, until undo brings them back.
  const shown = find(leftId) ?? find(chosenId) ?? waiting[0];
  if (shown?.id !== chosenId) {
    setLeftId(find(chosenId) ? undefined : chosenId);
    setChosenId(shown?.id);
  }

  function choose(id: string) {
    setLeftId(undefined);
    setChosenId(id);
  }

  // Moves focus to the new name, but not when the page first opens.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastShownId = useRef(shown?.id);
  useEffect(() => {
    if (lastShownId.current === shown?.id) return;
    lastShownId.current = shown?.id;
    headingRef.current?.focus({ preventScroll: true });
  }, [shown?.id]);

  const students = (list: CaseloadEntry[]) => (
    <>
      <ul className="space-y-3 lg:hidden">
        {list.map((student) => (
          <StudentCard
            key={student.id}
            student={student}
            today={today}
            isFirst={student.id === waiting[0]?.id}
          />
        ))}
      </ul>
      <ul className="hidden divide-y divide-line lg:block">
        {list.map((student) => (
          <StudentPick
            key={student.id}
            student={student}
            isSelected={student.id === shown?.id}
            onChoose={() => choose(student.id)}
          />
        ))}
      </ul>
    </>
  );

  return (
    <div
      className={
        shown
          ? "lg:mt-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start xl:grid-cols-2 lg:gap-6"
          : "lg:mt-6"
      }
    >
      <div className="lg:overflow-hidden lg:rounded-lg lg:border lg:border-line lg:bg-card">
        <Section
          id="now"
          title="Needs you now"
          count={now.length}
          band="now"
          className="lg:mt-0"
        >
          {now.length > 0 ? (
            students(now)
          ) : (
            <p className="lg:p-4">Nobody right now. Nice work.</p>
          )}
        </Section>
        <Section
          id="soon"
          title="Keep an eye on"
          count={soon.length}
          band="soon"
          className="lg:mt-0"
        >
          {soon.length > 0 ? (
            students(soon)
          ) : (
            <p className="lg:p-4">Nothing to watch.</p>
          )}
        </Section>
      </div>
      {shown && (
        <div className="sticky top-18 hidden lg:block">
          {/* Keyed, so an open form never carries over to someone else. */}
          <StudentPanel
            key={shown.id}
            student={shown}
            today={today}
            headingRef={headingRef}
          />
        </div>
      )}
    </div>
  );
}
