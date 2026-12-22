import type {
  SessionEntry,
  StudentDetail,
} from "@/server/caseload/student-detail";
import { Card } from "./card";
import { SessionAnswer } from "./session-answer";

/** Anything waiting for an answer comes first. */
export function Sessions({
  sessions,
}: {
  sessions: StudentDetail["sessions"];
}) {
  const { needsLogging, upcoming, past } = sessions;
  if (needsLogging.length + upcoming.length + past.length === 0) {
    return (
      <Card>
        <p>No sessions yet.</p>
      </Card>
    );
  }
  return (
    <Card>
      <div className="space-y-6">
        <Group title="Did this happen?" entries={needsLogging} ask />
        <Group title="Coming up" entries={upcoming} />
        <Group title="Past" entries={past} />
      </div>
    </Card>
  );
}

function Group({
  title,
  entries,
  ask = false,
}: {
  title: string;
  entries: SessionEntry[];
  ask?: boolean;
}) {
  if (entries.length === 0) return null;
  return (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <ul className="divide-y divide-line">
        {entries.map((session) => (
          <li key={session.id} className="py-3 first:pt-0 last:pb-0">
            <p className="font-medium">{session.label}</p>
            <p className="text-soft">
              {session.time}
              {session.statusLabel && `. ${session.statusLabel}`}
            </p>
            {session.notes && (
              <p className="mt-1 whitespace-pre-line">{session.notes}</p>
            )}
            {ask && (
              <SessionAnswer
                id={session.id}
                label={session.label}
                time={session.time}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
