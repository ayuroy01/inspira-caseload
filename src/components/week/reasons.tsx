import type { Flag } from "@/lib/priority/types";

/** Why a student is on the list. Headlines first, so it can be skimmed. */
export function Reasons({
  flags,
  movedUpBySeveral,
  isUrgent = false,
}: {
  flags: Flag[];
  movedUpBySeveral: boolean;
  /** Colors the first reason, for a student who needs you now. */
  isUrgent?: boolean;
}) {
  return (
    <>
      {movedUpBySeveral && (
        <p className="mb-1 text-soft">Several smaller things at once:</p>
      )}
      <ul className="space-y-2">
        {flags.map((flag, index) => (
          <li key={`${index}-${flag.reason}`}>
            <span
              className={`font-semibold ${isUrgent && index === 0 ? "text-now" : ""}`}
            >
              {flag.reason}
            </span>{" "}
            {flag.detail && <span className="text-soft">{flag.detail}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
