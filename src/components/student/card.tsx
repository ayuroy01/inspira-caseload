import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      {children}
    </div>
  );
}
