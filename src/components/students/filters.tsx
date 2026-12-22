import { Button } from "@/components/ui/button";
import { Field, inputLook } from "@/components/ui/field";
import { STAGE_LABELS } from "@/lib/labels";
import type { ListStudents } from "@/lib/requests";

/** A plain form that reloads the page, so it works without JavaScript. */
export function Filters({ query }: { query: ListStudents }) {
  return (
    <form action="/students" role="search" className="mt-4 space-y-3">
      <Field label="Search by name">
        <input
          type="search"
          name="search"
          maxLength={100}
          defaultValue={query.search}
          className={inputLook}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Stage">
          <select name="stage" defaultValue={query.stage} className={inputLook}>
            <option value="">Any stage</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sort by">
          <select name="sort" defaultValue={query.sort} className={inputLook}>
            <option value="attention">Needs attention first</option>
            <option value="name">Name</option>
            <option value="quiet">Longest since a session</option>
          </select>
        </Field>
      </div>
      <Button type="submit" look="primary" className="w-full sm:w-auto">
        Show
      </Button>
    </form>
  );
}
