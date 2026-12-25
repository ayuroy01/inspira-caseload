import type { Locator } from "@playwright/test";
import { expect, test } from "./fixtures";
import { isWide, open as openStudent } from "./helpers";

test("settling a GPA conflict clears the reason", async ({ page }) => {
  await page.goto("/");
  // The panel shows one student at a time, so choose one with a conflict.
  if (isWide(page)) await openStudent(page, "Mei-Ling Zhao");
  await page.getByRole("link", { name: "Pick the right one" }).first().click();
  await expect(page).toHaveURL(/#numbers$/);

  await page.goto("/students/mei-ling-zhao");
  await expect(page.getByText("2 versions of GPA.")).toBeVisible();
  await page.getByRole("button", { name: /3\.52/ }).click();
  await expect(page.getByText("2 versions of GPA.")).toHaveCount(0);
  await expect(page.getByText("You confirmed this")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("2 versions of GPA.")).toBeVisible();
});

test("a nearly empty record says what's missing", async ({ page }) => {
  await page.goto("/students/nathaniel-brooks");
  await expect(page.getByText("Not enough on file to judge.")).toBeVisible();
  await expect(page.getByText("Not known").first()).toBeVisible();
});

test("finds a student by name and opens them", async ({ page }) => {
  await page.goto("/students");
  await page.getByRole("searchbox").fill("sullivan");
  await page.getByRole("button", { name: "Show" }).click();
  await page.getByRole("link", { name: "Liam O'Sullivan" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Liam O'Sullivan" }),
  ).toBeVisible();
});

test("the full list shows each student's next deadline and tasks", async ({
  page,
}) => {
  await page.goto("/students?search=chloe");
  const main = page.getByRole("main");
  await expect(main).toContainText(
    "Interview at Oregon Health & Science University",
  );
  await page.goto("/students?search=hannah");
  if (isWide(page)) {
    const row = page.getByRole("row", { name: /Hannah Lindqvist/ });
    await expect(row.getByRole("cell").nth(3)).toHaveText("3");
  } else {
    await expect(main).toContainText("3 tasks owed");
  }
});

test("the full list says how far each application is", async ({ page }) => {
  await page.goto("/students?search=grace");
  await expect(
    page.getByText("1 of 4 parts ready").filter({ visible: true }),
  ).toHaveCount(1);
});

test("clicking anywhere on a student's line opens them", async ({ page }) => {
  // Clicks the middle of the line, well away from the name.
  const clickLine = (locator: Locator) =>
    locator
      .filter({ hasText: "Chloe Bennett" })
      .filter({ visible: true })
      .click({ timeout: 5000 });

  await page.goto("/students?search=chloe");
  await clickLine(page.getByRole("main").locator("tr, li"));
  await expect(page).toHaveURL(/chloe-bennett$/);

  await page.goto("/");
  await clickLine(
    page.getByRole("region", { name: /^On track/ }).getByRole("listitem"),
  );
  await expect(page).toHaveURL(/chloe-bennett$/);
});

test("menus open from their label, calendars from the whole box", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const opened = (element: Element) =>
      document.documentElement.setAttribute(
        "data-opened",
        element.getAttribute("name") ?? "",
      );
    HTMLSelectElement.prototype.showPicker = function () {
      opened(this);
    };
    HTMLInputElement.prototype.showPicker = function () {
      opened(this);
    };
  });
  const html = page.locator("html");
  await page.goto("/students");
  await page.getByText("Sort by").click({ position: { x: 5, y: 5 } });
  await expect(html).toHaveAttribute("data-opened", "sort");

  await page.goto("/students/mei-ling-zhao");
  await page
    .getByLabel("New date for First school list")
    .click({ position: { x: 20, y: 20 } });
  await expect(html).toHaveAttribute("data-opened", "day");
});

test("goes through every student page by page", async ({ page }) => {
  await page.goto("/students?sort=name");
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(page).toHaveURL(/sort=name/);
});

test("refuses bad input with a clear message", async ({ request }) => {
  const book = (data: object) =>
    request.post("/api/students/amara-okafor/sessions", { data });
  const past = await book({
    kind: "CHECK_IN",
    day: "2020-01-01",
    time: "09:00",
  });
  expect(past.status()).toBe(400);
  expect((await past.json()).error.message).toBe(
    "Choose a time in the future.",
  );
  expect((await book({ kind: "CHECK_IN", extra: 1 })).status()).toBe(400);
  expect((await request.get("/api/students/nobody")).status()).toBe(404);
  const task = (data: object) =>
    request.post("/api/students/amara-okafor/tasks", { data });
  expect((await task({ title: "  ", dueOn: null })).status()).toBe(400);
  expect((await task({ title: "a\0b", dueOn: null })).status()).toBe(400);
  expect((await task({ title: "x".repeat(121), dueOn: null })).status()).toBe(
    400,
  );
  expect((await task({ title: "Essay", dueOn: "2020-01-01" })).status()).toBe(
    400,
  );
  // A null character, which the database can't handle.
  expect((await request.get("/api/students/a%00b")).status()).toBe(404);
  const note = await request.put("/api/students/amara-okafor/review", {
    data: { note: "a\0b" },
  });
  expect(note.status()).toBe(400);
});
