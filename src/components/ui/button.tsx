import type { ComponentProps } from "react";

const LOOKS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "border border-line bg-card text-ink hover:bg-page",
  quiet: "text-brand underline underline-offset-4 hover:text-brand-dark",
} as const;

export function buttonLook(look: keyof typeof LOOKS): string {
  // At least 44px tall, so it's easy to hit with a thumb.
  return `inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-center text-base font-medium transition-colors disabled:opacity-60 ${LOOKS[look]}`;
}

export function Button({
  look = "secondary",
  className = "",
  type = "button",
  ...rest
}: ComponentProps<"button"> & { look?: keyof typeof LOOKS }) {
  return (
    <button
      type={type}
      className={`${buttonLook(look)} ${className}`}
      {...rest}
    />
  );
}
