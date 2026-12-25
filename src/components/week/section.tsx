import type { ReactNode } from "react";

/** From lg each section is boxed, and its heading becomes a colored band. */
const BANDS = {
  now: "lg:bg-now-solid lg:text-white",
  soon: "lg:bg-soon-tint lg:text-soon",
  "on-track": "lg:bg-ok-tint lg:text-ok",
} as const;

export function Section({
  id,
  title,
  count,
  band,
  className = "",
  children,
}: {
  id: string;
  title: string;
  count: number;
  band?: keyof typeof BANDS;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`mt-10 ${className}`}
    >
      <h2
        id={`${id}-title`}
        className={`mb-3 text-xl font-semibold ${band ? `lg:mb-0 lg:px-4 lg:py-2 lg:text-lg ${BANDS[band]}` : ""}`}
      >
        {title}{" "}
        <span
          className={`font-normal text-soft ${band ? "lg:text-inherit" : ""}`}
        >
          ({count})
        </span>
      </h2>
      {children}
    </section>
  );
}
