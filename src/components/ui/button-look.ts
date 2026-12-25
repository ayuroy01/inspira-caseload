const LOOKS = {
  primary: "bg-brand text-on-brand hover:bg-brand-dark",
  outline: "border border-brand bg-card text-brand hover:bg-brand-tint",
  secondary: "border border-field bg-card text-ink hover:bg-page",
  /** A version to pick between, when two sources disagree. */
  choice: "border border-soon bg-card text-ink hover:bg-page",
  quiet: "text-brand underline underline-offset-4 hover:text-brand-dark",
} as const;

export type Look = keyof typeof LOOKS;

/** Shared by buttons and by links that look like one. */
export function buttonLook(look: Look): string {
  // At least 44px tall, so it's easy to hit with a thumb.
  return `inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-center text-base font-medium transition-colors aria-disabled:opacity-60 ${LOOKS[look]}`;
}
