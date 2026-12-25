import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-card p-4 sm:p-5 xl:border-0 xl:bg-transparent xl:p-0">
      {children}
    </div>
  );
}
