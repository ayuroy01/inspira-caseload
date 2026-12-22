import type { Flag } from "@/lib/priority/types";

/** Why a student is on the list. Headlines first, so it can be skimmed. */
export function Reasons({
  flags,
  movedUpBySeveral,
}: {
  flags: Flag[];
  movedUpBySeveral: boolean;
}) {
  return (
    <>
      {movedUpBySeveral && (
        <p className="mb-1 text-soft">Several smaller things at once:</p>
      )}
      <ul className="space-y-2">
        {flags.map((flag) => (
          <li key={flag.key}>
            <span className="font-semibold">{flag.reason}</span>{" "}
            {flag.detail && <span className="text-soft">{flag.detail}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
