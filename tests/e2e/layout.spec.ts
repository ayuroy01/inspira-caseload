import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { entry, isWide, needsYouNow, panel } from "./helpers";

const PAGES = [
  ["This week", "/"],
  ["All students", "/students"],
  ["a student", "/students/mei-ling-zhao"],
  ["an application", "/students/grace-oyelaran/application"],
  ["a missing page", "/nowhere"],
] as const;

const WIDTHS = [320, 768, 1024, 1440, 1920];

test.describe("list and panel", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1024,
    "Smaller screens show cards",
  );
  test.beforeEach(({ page }) => page.goto("/"));

  test("choosing a line opens that student in the panel", async ({ page }) => {
    const line = entry(page, "Daniel Reyes");
    await line.click();
    await expect(panel(page, "Daniel Reyes")).toContainText("Texas Tech");
    await expect(line).toHaveAttribute("aria-current", "true");
    await expect(panel(page, "Hannah Lindqvist")).toHaveCount(0);
  });

  test("reviewing opens the next student, and undo goes back", async ({
    page,
  }) => {
    const heading = (name: string) => page.getByRole("heading", { name });
    await page
      .getByRole("button", { name: "Mark reviewed: Hannah Lindqvist" })
      .click();
    await expect(heading("Sofia Marchetti")).toBeFocused();

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(heading("Hannah Lindqvist")).toBeFocused();
    await expect(panel(page, "Sofia Marchetti")).toHaveCount(0);
  });

  test("fixing one reason keeps the student on screen", async ({ page }) => {
    // She has more than one reason, so she only moves down the list.
    const hannah = panel(page, "Hannah Lindqvist");
    await hannah.getByRole("button", { name: "Add a task" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("textbox").first().fill("Call the school");
    await sheet.getByRole("button", { name: "Add it" }).click();
    await expect(page.getByRole("status")).toContainText("Task added");
    await expect(hannah).toBeVisible();
  });

  test("only one button is filled", async ({ page }) => {
    await expect(needsYouNow(page)).toBeVisible();
    const filled = await page
      .getByRole("main")
      .locator("button, a")
      .evaluateAll((elements) =>
        elements
          .filter(
            (element) =>
              element.checkVisibility() &&
              // The brand color in light mode.
              getComputedStyle(element).backgroundColor === "rgb(30, 58, 95)",
          )
          .map((element) => element.textContent),
      );
    expect(filled).toEqual(["Read the draft"]);
  });

  test("an open sheet stays when the screen gets narrow", async ({ page }) => {
    await panel(page, "Hannah Lindqvist")
      .getByRole("button", { name: "Add a note" })
      .click();
    await page.setViewportSize({ width: 800, height: 1000 });
    await expect(
      page.getByRole("dialog", { name: "Note about Hannah" }),
    ).toBeVisible();
  });
});

test("dark mode is remembered, and can be switched back", async ({ page }) => {
  const html = page.locator("html");
  const body = page.locator("body");
  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(body).toHaveCSS("background-color", "rgb(15, 23, 34)");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "All students" }).click();
  await expect(page).toHaveURL(/students/);
  await page.goBack();
  await expect(body).toHaveCSS("background-color", "rgb(15, 23, 34)");

  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(body).toHaveCSS("background-color", "rgb(246, 248, 251)");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test.describe("in dark mode", () => {
  test.beforeEach(({ context, baseURL }) =>
    context.addCookies([{ name: "theme", value: "dark", url: baseURL }]),
  );

  for (const [name, path] of PAGES) {
    test(`${name} is accessible`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }

  test("a sheet is accessible", async ({ page }) => {
    // Skips the fade-in, which would be measured half-transparent.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    if (isWide(page)) {
      await panel(page, "Hannah Lindqvist")
        .getByRole("button", { name: "Book a session" })
        .click();
    } else {
      await page
        .getByRole("button", { name: "More for Hannah Lindqvist" })
        .click();
    }
    await expect(page.getByRole("dialog")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
});

test("the full list never splits an ordinary word", async ({ page }) => {
  test.skip(!isWide(page), "Phones show cards.");
  for (const width of [1024, 1280, 1440, 1536, 1728, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/students");
    const split = await page.getByRole("table").evaluate((table) => {
      const texts = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const found: string[] = [];
      while (texts.nextNode()) {
        const node = texts.currentNode as Text;
        for (const { 0: word, index } of node.data.matchAll(/[\w,.]+/g)) {
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          const tops = [...range.getClientRects()].map(({ top }) => top);
          if (new Set(tops).size > 1) found.push(word);
        }
      }
      return found;
    });
    expect(split, `at ${width}px`).toEqual([]);
  }
});

test("a very long word never pushes a page sideways", async ({ page }) => {
  const post = (path: string, data: object) =>
    page.request.post(`/api/students/${path}`, { data });
  const word = "x".repeat(120);
  // Late, so it's the first thing the card says about him.
  const task = await post("liam-osullivan/tasks", { title: word, dueOn: null });
  const { data } = (await task.json()) as { data: { id: string } };
  await page.request.patch(`/api/tasks/${data.id}`, {
    data: { dueOn: "2020-01-01" },
  });
  await post("liam-osullivan/activities", {
    kind: "OTHER",
    title: word,
    dates: word,
    organization: word,
    contact: word,
    hours: 1,
    hoursToCome: null,
    description: word,
    isMostMeaningful: false,
    meaning: "",
    feedback: word,
    receivedOn: null,
    nextDue: null,
    reopen: null,
  });
  for (const path of [
    "/",
    "/students?search=liam",
    "/students/liam-osullivan",
    "/students/liam-osullivan/application",
  ]) {
    await page.goto(path);
    await expect(page.getByText(word).first()).toBeAttached();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const needed = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(needed, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});

for (const [name, path] of PAGES) {
  test(`${name}: no sideways scroll at any width`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      // Compared with the width asked for: a phone's window grows to fit.
      const needed = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(needed, `at ${width}px`).toBeLessThanOrEqual(width);
    }
  });
}
