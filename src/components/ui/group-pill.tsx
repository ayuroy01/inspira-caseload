import type { Group } from "@/lib/priority/types";

const GROUPS: Record<Group, { label: string; look: string }> = {
  now: { label: "Needs you now", look: "bg-now-solid text-white" },
  soon: { label: "Keep an eye on", look: "bg-soon-tint text-soon" },
  "on-track": { label: "On track", look: "bg-ok-tint text-ok" },
};

export function GroupPill({ group }: { group: Group }) {
  const { label, look } = GROUPS[group];
  return (
    <span
      className={`inline-block rounded-md px-2.5 py-1 text-sm font-semibold whitespace-nowrap ${look}`}
    >
      {label}
    </span>
  );
}
