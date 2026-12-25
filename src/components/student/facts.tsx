import type { FactEntry } from "@/server/caseload/student-detail";
import { Card } from "./card";
import { ChangeFactButton, FactChoices } from "./fact-buttons";

/** Always in the student's own words, never a tidied-up value. */
export function Facts({ facts }: { facts: FactEntry[] }) {
  const hasScore = facts.some(
    ({ field, resolved }) => field === "MCAT_SCORE" && "reading" in resolved,
  );
  // A test date stops mattering once there's a score, and a graduation date
  // nobody mentioned isn't expected yet.
  const shown = facts.filter(
    ({ field, resolved }) =>
      !(field === "MCAT_DATE" && hasScore) &&
      !(field === "GRADUATION_DATE" && resolved.state === "missing"),
  );
  return (
    <Card>
      <ul className="divide-y divide-line">
        {shown.map((fact) => (
          <li key={fact.field} className="py-4 first:pt-0 last:pb-0">
            <h3 className="font-semibold">{fact.label}</h3>
            <Value fact={fact} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Value({ fact: { label, resolved, records } }: { fact: FactEntry }) {
  if (resolved.state === "missing") {
    return <p className="text-soft">Not known</p>;
  }
  if (resolved.state === "unreadable") {
    const record = records.find(({ id }) => id === resolved.fact.id);
    return (
      <>
        <p>&ldquo;{resolved.fact.rawText}&rdquo;</p>
        <p className="text-soft">Not clear enough to use</p>
        {record && <Origin record={record} />}
      </>
    );
  }
  if (resolved.state === "conflict") {
    const ids = [resolved.fact, ...resolved.disagreeing].map(({ id }) => id);
    return (
      <FactChoices
        label={label}
        confirmedId={resolved.fact.confirmedOn ? resolved.fact.id : null}
        choices={records.filter(({ id }) => ids.includes(id))}
      />
    );
  }
  const record = records.find(({ id }) => id === resolved.fact.id);
  return (
    <>
      <p className="text-lg">{resolved.fact.rawText}</p>
      {record && <Origin record={record} />}
      {resolved.outOfDate && <p className="text-soon">Worth asking again</p>}
      {resolved.fact.confirmedOn && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="font-medium text-brand">You confirmed this</p>
          <ChangeFactButton id={resolved.fact.id} label={label} />
        </div>
      )}
    </>
  );
}

function Origin({ record }: { record: FactEntry["records"][number] }) {
  return (
    <p className="text-soft">
      From the {record.sourceName}. {record.recordedLabel}.
    </p>
  );
}
