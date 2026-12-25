import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

test("a waiting draft leads from this week to the essay itself", async ({
  page,
}) => {
  await page.goto("/students/ruth-abramson");
  await expect(region(page, "What needs attention")).toContainText(
    "Personal essay: waiting 9 days for you to read it.",
  );
  await page.getByRole("link", { name: "Read the draft" }).click();
  await expect(page).toHaveURL(/ruth-abramson\/application#essays$/);
  // Already open, so there is nothing left to click.
  await expect(page.getByText(/the thing I am best at is soup/)).toBeVisible();
});

test("feedback hands the draft back to the student", async ({ page }) => {
  await page.goto("/students/olivia-ferreira");
  await expect(region(page, "Application")).toContainText(
    "1 draft waiting for you to read.",
  );
  await page.getByRole("link", { name: "Essays and activities" }).click();
  await expect(page).toHaveURL(/olivia-ferreira\/application$/);
  const essays = region(page, "Essays");
  await expect(essays).toContainText("Arrived 2 days ago");

  await page
    .getByRole("button", { name: "Edit or give feedback: Personal essay" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Personal essay" });
  const status = sheet.getByLabel("Where is it now?");
  await expect(status).toHaveValue("TO_REVIEW");
  await sheet.getByLabel("Your feedback").fill("Lovely. Send it.");
  await expect(status).toHaveValue("DRAFTING");
  await sheet.getByRole("button", { name: "Save" }).click();

  await expect(essays).toContainText("Lovely. Send it.");
  await expect(essays).toContainText("With the student");
  await expect(region(page, "Ready to submit?")).not.toContainText("draft");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(essays).toContainText("Arrived 2 days ago");
});

test("fixing an activity clears its problem", async ({ page }) => {
  await page.goto("/students/grace-oyelaran/application");
  const activities = region(page, "Activities");
  await expect(activities).toContainText("No hours yet.");
  await activities
    .getByRole("button", {
      name: "Edit or give feedback: Emergency department scribe",
    })
    .click();
  await page.getByLabel("Total hours").fill("510");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(activities).toContainText("510 hours");
  await expect(activities).not.toContainText("No hours yet.");
});

test("compares activity hours with the profile", async ({ page }) => {
  await page.goto("/students/ruth-abramson/application");
  const activities = region(page, "Activities");
  const mismatch = "Clinical: 1,150 hours here, 1,400 hours on file.";
  await expect(activities).toContainText(mismatch);
  await activities
    .getByRole("button", { name: "Edit or give feedback: Hospice aide" })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Which patient do you still think about");
  const hours = sheet.getByLabel("Total hours");
  await hours.fill("1400");
  // Scrolling over the box used to change the number.
  await hours.hover();
  await page.mouse.wheel(0, 300);
  await expect(hours).toHaveValue("1400");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(activities).toContainText("1,400 hours");
  await expect(activities).not.toContainText(mismatch);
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
  const refusal = sheet.getByRole("alert");
  await expect(refusal).toContainText("over the limit");
  await expect(refusal).toBeInViewport();
  await sheet.getByLabel("Where is it now?").selectOption("With the student");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(region(page, "Essays")).toContainText("4 characters over");
});

test("an old refusal doesn't follow you to the next form", async ({ page }) => {
  await page.goto("/students/noor-rahimi/application");
  await page.getByRole("button", { name: "Add the personal essay" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Where is it now?").selectOption("Final");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByRole("alert")).toContainText("Add the draft first.");
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  await sheet.getByRole("button", { name: "Close without saving" }).click();
  await page.getByRole("button", { name: "Add an activity" }).click();
  await expect(sheet.getByLabel("Activity")).toBeVisible();
  await expect(sheet.getByRole("alert")).toHaveCount(0);
});

test("only the counselor marks the letters ready", async ({ page }) => {
  await page.goto("/students/grace-oyelaran/application");
  const ready = region(page, "Ready to submit?");
  await expect(ready).toContainText("1 of 3 ready to submit.");
  await ready.getByRole("button", { name: "Mark ready: Letters" }).click();
  await expect(ready).toContainText("You marked this ready");
  // Letters can follow later, so they don't count toward submitting.
  await expect(ready).toContainText("1 of 3 ready to submit.");
  await ready.getByRole("button", { name: "Mark ready: School list" }).click();
  await expect(ready).toContainText("2 of 3 ready to submit.");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(ready).toContainText("1 of 3 ready to submit.");
});

test("closing with unsaved writing asks first", async ({ page }) => {
  await page.goto("/students/priya-raman/application");
  const open = page.getByRole("button", {
    name: "Edit or give feedback: Personal essay",
  });
  const sheet = page.getByRole("dialog");
  await open.click();
  // Nothing typed, nothing to lose.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(open).toBeFocused();

  await open.click();
  await sheet.getByLabel("Your feedback").fill("Half a thought");
  await page.keyboard.press("Escape");
  await expect(sheet.getByRole("alert")).toContainText("without saving");
  await sheet.getByRole("button", { name: "Keep editing" }).click();
  await expect(sheet.getByLabel("Your feedback")).toHaveValue("Half a thought");
  await page.mouse.click(5, 5);
  await sheet.getByRole("button", { name: "Close without saving" }).click();
  await expect(sheet).toHaveCount(0);
});

test("pasting too much says so instead of cutting it off", async ({ page }) => {
  await page.goto("/students/priya-raman/application");
  await page
    .getByRole("button", { name: "Edit or give feedback: Personal essay" })
    .click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Your feedback").fill("a".repeat(2600));
  await expect(sheet).toContainText("600 characters too long");
});

test("removing an essay can be undone with its draft", async ({ page }) => {
  await page.goto("/students/hannah-lindqvist/application");
  const essay = "Edit or give feedback: Rosalind Franklin: why this school";
  await page.getByRole("button", { name: essay }).click();
  await page.getByRole("button", { name: "Remove this essay" }).click();
  await expect(page.getByRole("button", { name: essay })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: essay }).click();
  await expect(page.getByLabel("Draft")).toHaveValue(/train beside the nurses/);
  await expect(page.getByLabel("Which deadline is it for?")).toHaveValue(/./);
});

test("the essay and activity sheets are accessible", async ({ page }) => {
  // Skips the fade-in, which would be measured half-transparent.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/students/grace-oyelaran/application");
  for (const name of [
    "Edit or give feedback: Personal essay",
    "Edit or give feedback: Blood bank lab assistant",
  ]) {
    await page.getByRole("button", { name }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
    await sheet.getByRole("button", { name: "Close" }).click();
  }
});
