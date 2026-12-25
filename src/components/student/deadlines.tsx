import type { DeadlineEntry } from "@/server/caseload/student-detail";
import { Card } from "./card";
import { DeadlineButton } from "./deadline-button";

/** Soonest first. Estimated dates are only a guide, so they can't be ticked. */
export function Deadlines({ deadlines }: { deadlines: DeadlineEntry[] }) {
  return (
    <Card>
      {deadlines.length === 0 ? (
        <p>No deadlines.</p>
      ) : (
        <ul className="divide-y divide-line">
          {deadlines.map((deadline) => (
            <li key={deadline.id} className="py-4 first:pt-0 last:pb-0">
              <p className="font-medium">{deadline.title}</p>
              <p className="text-soft">
                {deadline.dateLabel}, {deadline.relativeLabel}
                {deadline.isEstimated && ". This date is estimated"}
                {deadline.isDone && ". Done"}
              </p>
              {!deadline.isEstimated && (
                <div className="mt-2">
                  <DeadlineButton
                    id={deadline.id}
                    title={deadline.title}
                    isDone={deadline.isDone}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
