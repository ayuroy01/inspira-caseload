"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

/**
 * A table row that opens a page from anywhere on it. The name inside stays a
 * real link, which is what keyboards and screen readers use.
 */
export function LinkRow({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const router = useRouter();

  function open({ target, metaKey, ctrlKey }: MouseEvent) {
    // The link handles its own clicks, and selecting text isn't a click.
    if (target instanceof Element && target.closest("a")) return;
    if (window.getSelection()?.toString()) return;
    if (metaKey || ctrlKey) window.open(href, "_blank", "noopener");
    else router.push(href);
  }

  return (
    <tr onClick={open} className="cursor-pointer hover:bg-brand-tint">
      {children}
    </tr>
  );
}
