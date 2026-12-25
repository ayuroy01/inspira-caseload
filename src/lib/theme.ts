export const THEME_COOKIE = "theme";

export type Theme = "light" | "dark";

/** Light unless the cookie says exactly "dark", whatever else is in it. */
export function readTheme(value: string | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}
