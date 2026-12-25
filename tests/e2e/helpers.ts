import type { Locator, Page } from "@playwright/test";

/**
 * This week is a list beside a panel from 1024px, and cards below that. These
 * let one story run on both.
 */
export const isWide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

export const section = (page: Page, name: RegExp) =>
  page.getByRole("region", { name });

export const needsYouNow = (page: Page) => section(page, /^Needs you now/);

/** A student's card, or on a wide screen their line in the list. */
export function entry(
  page: Page,
  name: string,
  within: Locator = page.getByRole("main"),
): Locator {
  if (isWide(page)) {
    return within.getByRole("button", { name: new RegExp(`^${name} `) });
  }
  return within
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name }) });
}

export const panel = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

/** Where a student's buttons are: their card, or the panel once chosen. */
export async function open(page: Page, name: string): Promise<Locator> {
  if (!isWide(page)) return entry(page, name);
  await entry(page, name).click();
  return panel(page, name);
}

/** Picks one of the choices that sit under More on a card. */
export async function choose(page: Page, name: string, choice: string) {
  const student = await open(page, name);
  if (isWide(page)) {
    await student.getByRole("button", { name: choice }).click();
  } else {
    await student.getByRole("button", { name: `More for ${name}` }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: choice })
      .click();
  }
}
