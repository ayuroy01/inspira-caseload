"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", label: "This week" },
  { href: "/students", label: "All students" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-page/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="hidden py-3 text-lg font-semibold text-brand sm:block"
        >
          Caseload
        </Link>
        <nav aria-label="Main" className="-ml-3 flex gap-1 sm:ml-0">
          {PAGES.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="flex min-h-12 items-center border-b-3 border-transparent px-3 font-medium text-soft hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
