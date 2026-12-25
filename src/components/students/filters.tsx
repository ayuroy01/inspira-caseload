import { Button } from "@/components/ui/button";
import { Field, inputLook, Select } from "@/components/ui/field";
import { STAGE_LABELS } from "@/lib/labels";
import type { ListStudents } from "@/lib/requests";

/** A plain form that reloads the page, so it works without JavaScript. */
export function Filters({ query }: { query: ListStudents }) {
  return (
    <form
      action="/students"
      role="search"
      // Or going back shows the new choices above the old results.
      autoComplete="off"
      className="mt-4 space-y-3 lg:flex lg:items-end lg:gap-3 lg:space-y-0 lg:rounded-lg lg:border lg:border-line lg:bg-card lg:p-4"
    >
      <div className="lg:min-w-0 lg:grow">
        <Field label="Search by name">
          <input
            type="search"
            name="search"
            maxLength={100}
            defaultValue={query.search}
            className={inputLook}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:w-2/5 lg:shrink-0">
        <Field label="Stage">
          <Select name="stage" defaultValue={query.stage}>
            <option value="">Any stage</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Sort by">
          <Select name="sort" defaultValue={query.sort}>
            <option value="attention">Needs attention first</option>
            <option value="name">Name</option>
            <option value="quiet">Longest since a session</option>
          </Select>
        </Field>
      </div>
      <Button type="submit" look="primary" className="w-full sm:w-auto">
        Show
      </Button>
    </form>
  );
}
