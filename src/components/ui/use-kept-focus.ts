"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * A button can disappear with the thing it just changed. Someone on a keyboard
 * would then start again at the top of the page, so this puts them at the
 * heading of the section they were in. Returns the function that does it.
 */
export function useKeptFocus(): () => void {
  const headingId = useRef<string | null>(null);

  useEffect(() => {
    const remember = ({ target }: FocusEvent) => {
      if (!(target instanceof Element)) return;
      const section = target.closest("main section[aria-labelledby]");
      if (section) headingId.current = section.getAttribute("aria-labelledby");
    };
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, []);

  return useCallback(() => {
    if (document.activeElement !== document.body || !headingId.current) return;
    const heading = document.getElementById(headingId.current);
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }, []);
}
