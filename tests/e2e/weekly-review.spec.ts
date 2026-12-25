import { expect, test } from "./fixtures";
import {
  choose,
  entry,
  isWide,
  needsYouNow,
  open,
  panel,
  section,
} from "./helpers";

test.beforeEach(({ page }) => page.goto("/"));

test("says who to start with, and why", async ({ page }) => {
  await expect(
    page.getByText("9 students need you now. Start with Hannah."),
  ).toBeVisible();
  const first = needsYouNow(page).getByRole("listitem").first();
  await expect(first).toContainText("Hannah Lindqvist");
  await expect(first).toContainText(
    "Rosalind Franklin secondary application was due 2 days ago.",
  );
  if (isWide(page)) {
    await expect(panel(page, "Hannah Lindqvist")).toContainText(
      "Rosalind Franklin secondary application was due 2 days ago.",
    );
  }
});

test("booking a practice interview takes care of the reason, and undo brings it back", async ({
  page,
}) => {
  const amara = await open(page, "Amara Okafor");
  await amara
    .getByRole("button", { name: "Book a practice interview" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Book a session with Amara" });
  await expect(sheet.getByLabel("What for")).toHaveValue("INTERVIEW_PREP");
  await sheet.getByRole("button", { name: "Book it" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Practice interview booked with Amara",
  );
  await expect(entry(page, "Amara Okafor", needsYouNow(page))).toHaveCount(0);
  await expect(section(page, /^On track/)).toContainText("Amara Okafor");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(entry(page, "Amara Okafor", needsYouNow(page))).toBeVisible();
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
    .getByRole("button", { name: "Put back: Hannah Lindqvist" })
    .click();
  await expect(page.getByText("Start with Hannah.")).toBeVisible();
});

test("finishing late work clears it", async ({ page }) => {
  const sofia = await open(page, "Sofia Marchetti");
  await sofia.getByRole("button", { name: "See what's missing" }).click();
  await page
    .getByRole("button", { name: "Done: First draft of the letter" })
    .click();
  await expect(page.getByRole("status")).toContainText("Task done.");
  await expect(entry(page, "Sofia Marchetti", needsYouNow(page))).toHaveCount(
    0,
  );
});

test("a new task shows up at once, and can be undone", async ({ page }) => {
  await choose(page, "Toby Nguyen", "Add a task");
  const sheet = page.getByRole("dialog", { name: "Add a task for Toby" });
  await sheet.getByLabel("What does Toby need to do?").fill("Pick two clubs");
  await sheet.getByRole("button", { name: "Add it" }).click();
  await expect(page.getByRole("status")).toContainText("Task added for Toby.");

  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeEnabled();
  await page.goto("/students/tobias-nguyen");
  const task = page.getByText("Pick two clubs");
  await expect(task).toBeVisible();
  await page.getByRole("button", { name: "Done: Pick two clubs" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(
    page.getByRole("button", { name: "Done: Pick two clubs" }),
  ).toBeVisible();
});

test("a task ticked off by mistake can go back later", async ({ page }) => {
  await page.goto("/students/ruth-abramson");
  const tasks = page.getByRole("region", { name: "Tasks", exact: true });
  const title = "Two new letter writers confirmed";
  await tasks.getByRole("button", { name: `Done: ${title}` }).click();
  await expect(page.getByRole("status")).toContainText("Task done.");
  // Long after the undo message has gone.
  await page.reload();
  await tasks.getByText(/^Done \(/).click();
  await tasks
    .getByRole("button", { name: `Not done after all: ${title}` })
    .click();
  await expect(
    tasks.getByRole("button", { name: `Done: ${title}` }),
  ).toBeVisible();
});

test("an undo that a lost connection stopped can be tried again", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Mark reviewed: Hannah Lindqvist" })
    .click();
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeVisible();
  await page.route("**/api/students/**", (route) => route.abort());
  await undo.click();
  const again = page.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible();
  await page.unroute("**/api/students/**");
  await again.click();
  await expect(page.getByText("Start with Hannah.")).toBeVisible();
});

test("the keyboard undoes too, and the note was kept", async ({ page }) => {
  await choose(page, "Priya Raman", "Add a note");
  const box = page.getByLabel("What do you want to remember?");
  await box.fill("Call Thursday");
  await page.getByRole("button", { name: "Save and mark reviewed" }).click();
  const reviewed = section(page, /^Reviewed this week/);
  await expect(reviewed).toContainText("Call Thursday");
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeEnabled();
  await undo.focus();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("status")).toContainText("Undone.");
  await expect(reviewed).toHaveCount(0);
});

test("undo by keyboard never takes away a half-written note", async ({
  page,
}) => {
  const box = page.getByLabel("What do you want to remember?");
  await choose(page, "Priya Raman", "Add a note");
  await box.fill("Call Thursday");
  await page.getByRole("button", { name: "Save and mark reviewed" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();

  await choose(page, "Sofia Marchetti", "Add a note");
  await box.fill("Half a th");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Keep editing" }),
  ).toBeFocused();
  // Sent straight to the page. Pressing the keys would also undo the typing on
  // some computers, which is the browser's own doing.
  await page.evaluate(() =>
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }),
    ),
  );
  await page.keyboard.press("Enter");
  // Straight back to where the writing stopped.
  await expect(box).toBeFocused();
  await page.keyboard.type("ought");
  await expect(box).toHaveValue("Half a thought");
  await expect(section(page, /^Reviewed this week/)).toContainText("Priya");
});

test("nothing new opens while a save is on its way", async ({ page }) => {
  await page.route("**/review", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  const priya = await open(page, "Priya Raman");
  await priya
    .getByRole("button", { name: "Mark reviewed: Priya Raman" })
    .click();
  const opener = isWide(page) ? "Add a note" : "More for Priya Raman";
  await expect(priya.getByRole("button", { name: opener })).toBeDisabled();
});

test("a note is kept with the review", async ({ page }) => {
  await choose(page, "Priya Raman", "Add a note");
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
  await choose(page, "Toby Nguyen", "Snooze");
  await page.getByRole("button", { name: /^1 week/ }).click();
  await expect(entry(page, "Toby Nguyen", needsYouNow(page))).toHaveCount(0);
  await expect(section(page, /^Snoozed/)).toContainText("Toby Nguyen");
});

test("works with the keyboard alone", async ({ page }) => {
  // Wide screens start at the line in the list, phones at More.
  if (isWide(page)) {
    await entry(page, "Sofia Marchetti").focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Sofia Marchetti" }),
    ).toBeFocused();
  }
  const opener = isWide(page)
    ? panel(page, "Sofia Marchetti").getByRole("button", { name: "Add a note" })
    : page.getByRole("button", { name: "More for Sofia Marchetti" });
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", {
      name: isWide(page) ? "Note about Sofia" : "Sofia Marchetti",
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("a lost connection says so and keeps the form open", async ({ page }) => {
  await page.route("**/api/students/**", (route) => route.abort());
  const amara = await open(page, "Amara Okafor");
  await amara
    .getByRole("button", { name: "Book a practice interview" })
    .click();
  await page.getByRole("button", { name: "Book it" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "That didn't save.",
  );
});
