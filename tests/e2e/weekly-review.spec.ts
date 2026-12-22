import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const section = (page: Page, name: RegExp) =>
  page.getByRole("region", { name });
const needsYouNow = (page: Page) => section(page, /^Needs you now/);
const card = (page: Page, name: string) =>
  needsYouNow(page)
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name }) });

test.beforeEach(({ page }) => page.goto("/"));

test("says who to start with, and why", async ({ page }) => {
  await expect(
    page.getByText("9 students need you now. Start with Hannah."),
  ).toBeVisible();
  const first = needsYouNow(page).getByRole("heading", { level: 3 }).first();
  await expect(first).toHaveText("Hannah Lindqvist");
  await expect(card(page, "Hannah Lindqvist")).toContainText(
    "Rosalind Franklin secondary application was due 2 days ago.",
  );
});

test("booking a practice interview takes care of the reason, and undo brings it back", async ({
  page,
}) => {
  await card(page, "Amara Okafor")
    .getByRole("button", { name: "Book a practice interview" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Book a session with Amara" });
  await expect(sheet.getByLabel("What for")).toHaveValue("INTERVIEW_PREP");
  await sheet.getByRole("button", { name: "Book it" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Practice interview booked with Amara",
  );
  await expect(card(page, "Amara Okafor")).toHaveCount(0);
  await expect(section(page, /^On track/)).toContainText("Amara Okafor");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(card(page, "Amara Okafor")).toBeVisible();
});

test("marking reviewed moves the week forward", async ({ page }) => {
  await page
    .getByRole("button", { name: "Mark reviewed: Hannah Lindqvist" })
    .click();
  await expect(page.getByText("1 of 9 reviewed")).toBeVisible();
  await expect(page.getByText("Start with Sofia.")).toBeVisible();

  await page.reload();
  const reviewed = section(page, /^Reviewed this week/);
  await expect(reviewed).toContainText("Hannah Lindqvist");
  await reviewed
    .getByRole("button", { name: "Put Hannah Lindqvist back on the list" })
    .click();
  await expect(page.getByText("Start with Hannah.")).toBeVisible();
});

test("finishing late work clears it", async ({ page }) => {
  await card(page, "Sofia Marchetti")
    .getByRole("button", { name: "See what's missing" })
    .click();
  await page
    .getByRole("button", { name: "Done: First draft of the letter" })
    .click();
  await expect(page.getByRole("status")).toContainText("Task done.");
  await expect(card(page, "Sofia Marchetti")).toHaveCount(0);
});

test("a note is kept with the review", async ({ page }) => {
  await page.getByRole("button", { name: "More for Priya Raman" }).click();
  await page.getByRole("button", { name: "Add a note" }).click();
  await page
    .getByLabel("What do you want to remember?")
    .fill("Call her Thursday <script>alert(1)</script>");
  await page.getByRole("button", { name: "Save and mark reviewed" }).click();
  // Shown as plain text, never run.
  await expect(section(page, /^Reviewed this week/)).toContainText(
    "Call her Thursday <script>alert(1)</script>",
  );
});

test("snoozing hides a student until later", async ({ page }) => {
  await page.getByRole("button", { name: "More for Toby Nguyen" }).click();
  await page.getByRole("button", { name: "Snooze" }).click();
  await page.getByRole("button", { name: /^1 week/ }).click();
  await expect(card(page, "Toby Nguyen")).toHaveCount(0);
  await expect(section(page, /^Snoozed/)).toContainText("Toby Nguyen");
});

test("works with the keyboard alone", async ({ page }) => {
  const more = page.getByRole("button", { name: "More for Hannah Lindqvist" });
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Hannah Lindqvist" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(more).toBeFocused();
});

test("a lost connection says so and keeps the form open", async ({ page }) => {
  await page.route("**/api/students/**", (route) => route.abort());
  await card(page, "Amara Okafor")
    .getByRole("button", { name: "Book a practice interview" })
    .click();
  await page.getByRole("button", { name: "Book it" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "That didn't save.",
  );
});
