"use client";

import type { ComponentProps } from "react";
import { buttonLook, type Look } from "./button-look";

export function Button({
  look = "secondary",
  className = "",
  type = "button",
  disabled = false,
  onClick,
  ...rest
}: ComponentProps<"button"> & { look?: Look }) {
  return (
    <button
      type={type}
      className={`${buttonLook(look)} ${className}`}
      // Not the browser's own "disabled", which drops keyboard focus. Nobody
      // should lose their place because something is being saved.
      aria-disabled={disabled}
      onClick={(event) => {
        if (disabled) event.preventDefault();
        else onClick?.(event);
      }}
      {...rest}
    />
  );
}
