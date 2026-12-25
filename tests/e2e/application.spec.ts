import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { open } from "./helpers";

const region = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

test("a waiting draft leads from this week to the essay itself", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("4 drafts to read:")).toBeVisible();
  const ruth = await open(page, "Ruth Abramson");
  await expect(ruth).toContainText(
    "Personal essay: waiting 9 days for you to read it.",
  );
  await ruth.getByRole("link", { name: "Read the draft" }).click();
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
  // Changing your mind gives it back to you, with the day it arrived.
  const feedback = sheet.getByLabel("Your feedback");
  const arrived = sheet.getByLabel("When did it arrive?");
  const day = await arrived.inputValue();
  await feedback.fill("Hm");
  await expect(status).toHaveValue("DRAFTING");
  await feedback.fill("");
  await expect(status).toHaveValue("TO_REVIEW");
  await expect(arrived).toHaveValue(day);
  await feedback.fill("Lovely. One more pass.");
  // Asking for the next one puts it on the student's list.
  const due = sheet.getByLabel("Next version due (optional)");
  await expect(due).toHaveValue(/^\d{4}-\d\d-\d\d$/);
  await sheet.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("status")).toContainText("Next version due");
  await expect(essays).toContainText("Lovely. One more pass.");
  await expect(essays).toContainText("With the student");
  await expect(region(page, "Ready to submit?")).not.toContainText("draft");
  await page.goto("/students/olivia-ferreira");
  const tasks = region(page, "Tasks");
  await expect(tasks).toContainText("Personal essay, draft 4");

  // The fourth draft comes in, and nobody has to tick anything off.
  await page.goto("/students/olivia-ferreira/application");
  await essays
    .getByRole("button", { name: "Add the next draft: Personal essay" })
    .click();
  await sheet.getByRole("textbox", { name: "Draft" }).fill("The last one.");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Also ticked off: Personal essay, draft 4.",
  );
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("status")).toContainText("Undone.");
  await page.goto("/students/olivia-ferreira");
  await expect(tasks).toContainText("Personal essay, draft 4");
});

test("shows what changed since the last draft", async ({ page }) => {
  await page.goto("/students/olivia-ferreira/application");
  const essays = region(page, "Essays");
  await essays.getByText("See what changed since draft 2").click();
  await expect(essays.locator("ins").nth(1)).toBeVisible();
  await expect(essays.locator("del").nth(1)).toBeVisible();
});

test("an activity that came in can be waved through", async ({ page }) => {
  await page.goto("/students/ruth-abramson/application");
  const activities = region(page, "Activities");
  const ready = region(page, "Ready to submit?");
  await expect(ready).toContainText("1 of 3 for you to read");
  // Already open, like a draft that's waiting.
  await expect(activities.getByText(/mill/).last()).toBeVisible();
  const good = activities.getByRole("button", {
    name: "Looks good: Oral history of a mill town",
  });
  await good.click();
  await expect(ready).not.toContainText("1 of 3 for you to read");
  await expect(good).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(good).toBeVisible();
});

test("a new activity uses the types AMCAS has", async ({ page }) => {
  await page.goto("/students/noor-rahimi/application");
  await page.getByRole("button", { name: "Add an activity" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Activity", { exact: true }).fill("Poster on sleep");
  const kind = sheet.getByLabel("Experience type in AMCAS");
  await expect(kind.locator("option:not([disabled])")).toHaveCount(19);
  const toCome = sheet.getByLabel("Hours still to come");
  await kind.selectOption("VOLUNTEER_CLINICAL");
  await expect(toCome).toBeVisible();
  // AMCAS doesn't take planned hours for a poster.
  await kind.selectOption("PRESENTATION");
  await expect(toCome).toHaveCount(0);
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(region(page, "Activities")).toContainText(
    "AMCAS also needs dates, an organization and a contact.",
  );
});

test("the next draft keeps the last one, and ticks off its task", async ({
  page,
}) => {
  await page.goto("/students/leila-haddad/application");
  const essays = region(page, "Essays");
  await essays
    .getByRole("button", { name: "Add the next draft: Personal essay" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Personal essay, draft 2" });
  await expect(sheet).toContainText("Strong first draft. Next: one moment");
  await sheet.getByRole("textbox", { name: "Draft" }).fill("The night shift.");
  // Nobody pastes a draft without wanting it read.
  await expect(sheet.getByLabel("Where is it now?")).toHaveValue("TO_REVIEW");
  await sheet.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Also ticked off: Personal statement, second draft.",
  );
  await expect(essays).toContainText("Draft 2. Waiting for you to read.");
  await essays.getByText("Read draft 1").click();
  await expect(essays).toContainText("We open the bakery at four.");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(essays).not.toContainText("Draft 2");
  await page.goto("/students/leila-haddad");
  await expect(region(page, "Tasks")).toContainText(
    "Personal statement, second draft",
  );
});

test("feedback can be copied into an email", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/students/leila-haddad/application");
  await page.getByRole("button", { name: "Copy feedback" }).click();
  await expect(page.getByRole("status")).toContainText("Feedback copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^Strong first draft\./,
  );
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
  await page.getByLabel("Hours done").fill("510");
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
  const hours = sheet.getByLabel("Hours done");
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
  await expect(ready).toContainText("1 of 4 parts ready.");
  await ready.getByRole("button", { name: "Mark ready: Letters" }).click();
  await expect(ready).toContainText("You marked this ready");
  // The button that was pressed keeps the keyboard's place.
  await expect(
    ready.getByRole("button", { name: "Not ready after all: Letters" }),
  ).toBeFocused();
  // Letters can follow later, so they don't count toward submitting.
  await expect(ready).toContainText("1 of 4 parts ready.");
  await ready.getByRole("button", { name: "Mark ready: School list" }).click();
  await expect(ready).toContainText("2 of 4 parts ready.");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(ready).toContainText("1 of 4 parts ready.");
});

test("closing with unsaved writing asks first", async ({ page }) => {
  await page.goto("/students/priya-raman/application");
  const opener = page.getByRole("button", {
    name: "Edit or give feedback: Personal essay",
  });
  const sheet = page.getByRole("dialog");
  await opener.click();
  // Nothing typed, nothing to lose.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();

  await opener.click();
  await sheet.getByLabel("Your feedback").fill("Half a thought");
  await page.keyboard.press("Escape");
  await expect(sheet.getByRole("alert")).toContainText("without saving");
  // Browsers close it on a second or third Escape unless they're stopped.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(
    sheet.getByRole("button", { name: "Keep editing" }),
  ).toBeFocused();
  await sheet.getByRole("button", { name: "Keep editing" }).click();
  await expect(sheet.getByLabel("Your feedback")).toHaveValue("Half a thought");
  // Selecting text and letting go outside the sheet isn't closing it.
  const heading = (await sheet.getByRole("heading").boundingBox())!;
  await page.mouse.move(heading.x + 5, heading.y + 15);
  await page.mouse.down();
  await page.mouse.move(5, 5);
  await page.mouse.up();
  await expect(sheet.getByRole("alert")).toHaveCount(0);
  await page.mouse.click(5, 5);
  await sheet.getByRole("button", { name: "Close without saving" }).click();
  await expect(sheet).toHaveCount(0);
});

test("the Back button doesn't throw writing away", async ({ page }) => {
  await page.goto("/students/priya-raman");
  await page.getByRole("link", { name: "Essays and activities" }).click();
  await page
    .getByRole("button", { name: "Edit or give feedback: Personal essay" })
    .click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Your feedback").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Half a thought");
  await page.evaluate(() => history.back());
  await expect(sheet.getByRole("alert")).toContainText("without saving");
  await sheet.getByRole("button", { name: "Keep editing" }).click();
  await expect(sheet.getByLabel("Your feedback")).toHaveValue("Half a thought");
  await expect(page).toHaveURL(/application$/);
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
  await expect(page.getByRole("textbox", { name: "Draft" })).toHaveValue(
    /train beside the nurses/,
  );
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
