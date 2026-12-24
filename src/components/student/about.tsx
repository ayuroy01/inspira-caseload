import { listOf } from "@/lib/words";
import type { StudentDetail } from "@/server/caseload/student-detail";
import { Card } from "./card";

export function About({ fields }: { fields: StudentDetail["about"] }) {
  const known = fields.filter((field) => field.value !== null);
  const unknown = fields
    .filter((field) => field.value === null)
    .map((field) => field.label.toLowerCase());
  return (
    <Card>
      {known.length > 0 && (
        <dl className="space-y-3">
          {known.map(({ label, value }) => (
            <div
              key={label}
              className="sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3"
            >
              <dt className="text-soft">{label}</dt>
              <dd className="whitespace-pre-line">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {unknown.length > 0 && (
        <p className="mt-4 text-soft first:mt-0">
          Not known yet: {listOf(unknown)}.
        </p>
      )}
    </Card>
  );
}
