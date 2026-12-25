import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

test("reads a draft, leaves feedback and marks it final", async ({ page }) => {
  await page.goto("/students/olivia-ferreira");
  await expect(region(page, "Application")).toContainText(
    "1 draft waiting for you to read.",
  );
  await page.getByRole("link", { name: "Essays and activities" }).click();
  await expect(page).toHaveURL(/olivia-ferreira\/application$/);

  await page.getByRole("button", { name: "Open: Personal essay" }).click();
  const sheet = page.getByRole("dialog", { name: "Personal essay" });
  await expect(sheet.getByLabel("Draft")).toHaveValue(/bus driver/);
  await sheet.getByLabel("Your feedback").fill("Lovely. Send it.");
  await sheet.getByLabel("Where is it now?").selectOption("Final");
  await sheet.getByRole("button", { name: "Save" }).click();

  await expect(region(page, "Essays")).toContainText("Lovely. Send it.");
  await expect(region(page, "Ready to submit?")).not.toContainText("draft");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(region(page, "Essays")).toContainText("Waiting for you to read");
});

test("fixing an activity clears its problem", async ({ page }) => {
  await page.goto("/students/grace-oyelaran/application");
  const activities = region(page, "Activities");
  await expect(activities).toContainText("No hours yet.");
  await activities
    .getByRole("button", { name: "Open: Emergency department scribe" })
    .click();
  await page.getByLabel("Total hours").fill("510");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(activities).toContainText("510 hours");
  await expect(activities).not.toContainText("No hours yet.");
});

test("adds a school essay, and refuses to call it final while it's too long", async ({
  page,
}) => {
  await page.goto("/students/kwame-mensah/application");
  await page.getByRole("button", { name: "Add a school essay" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("School and question").fill("GW: why here");
  await sheet.getByLabel("Character limit (optional)").fill("10");
  await sheet.getByLabel("Draft").fill("Because of it.");
  await expect(sheet).toContainText("4 characters too long");

  // It can be saved while it's being shortened, but not called final.
  await sheet.getByLabel("Where is it now?").selectOption("Final");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByRole("alert")).toContainText("over the limit");
  await sheet
    .getByLabel("Where is it now?")
    .selectOption("Still being written");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(region(page, "Essays")).toContainText("4 characters over");
});

test("a letters task answers the checklist", async ({ page }) => {
  await page.goto("/students/grace-oyelaran/application");
  const ready = region(page, "Ready to submit?");
  const add = "Add a task: Letters of recommendation";
  await ready.getByRole("button", { name: add }).click();
  await page.getByRole("button", { name: "Add it" }).click();
  await expect(ready).toContainText("Not finished: Letters of recommendation");
  await expect(ready).toContainText("3 of 6 ready");

  await page.goto("/students/grace-oyelaran");
  await page
    .getByRole("button", { name: "Done: Letters of recommendation" })
    .click();
  await expect(region(page, "Application")).toContainText("4 of 6 ready");
});

test("removing an essay can be undone with its draft", async ({ page }) => {
  await page.goto("/students/hannah-lindqvist/application");
  const essay = "Open: Rosalind Franklin: why this school";
  await page.getByRole("button", { name: essay }).click();
  await page.getByRole("button", { name: "Remove this essay" }).click();
  await expect(page.getByRole("button", { name: essay })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: essay }).click();
  await expect(page.getByLabel("Draft")).toHaveValue(/train beside the nurses/);
});

test("the essay and activity sheets are accessible", async ({ page }) => {
  // Skips the fade-in, which would be measured half-transparent.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/students/grace-oyelaran/application");
  for (const name of [
    "Open: Personal essay",
    "Open: Blood bank lab assistant",
  ]) {
    await page.getByRole("button", { name }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
    // A click beside the sheet keeps the writing on screen.
    await page.mouse.click(5, 5);
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "Close" }).click();
  }
});
