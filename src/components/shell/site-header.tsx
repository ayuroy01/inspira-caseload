"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Theme } from "@/lib/theme";
import { ThemeButton } from "./theme-button";
import { SHELL } from "./width";

const PAGES = [
  { href: "/", label: "This week" },
  { href: "/students", label: "All students" },
] as const;

export function SiteHeader({ theme }: { theme: Theme }) {
  const pathname = usePathname();
  return (
    // The focus ring turns white here, and sits inside so none of it is cut off.
    <header className="sticky top-0 z-10 bg-bar text-white [&_:focus-visible]:-outline-offset-4 [&_:focus-visible]:outline-white">
      <div className={`${SHELL} flex items-center gap-2 sm:gap-8`}>
        <Link
          href="/"
          className="hidden py-3 font-heading text-xl font-semibold sm:block"
        >
          Caseload
        </Link>
        <nav aria-label="Main" className="-ml-3 flex gap-1 sm:ml-0">
          {PAGES.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="flex min-h-14 items-center border-y-4 border-transparent px-3 font-semibold text-bar-soft hover:text-white aria-[current=page]:border-b-white aria-[current=page]:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto">
          <ThemeButton initial={theme} />
        </div>
      </div>
    </header>
  );
}
