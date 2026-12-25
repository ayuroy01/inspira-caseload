import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { open as openStudent } from "./helpers";

const PAGES = [
  ["This week", "/"],
  ["All students", "/students"],
  ["a student", "/students/mei-ling-zhao"],
  ["an application", "/students/grace-oyelaran/application"],
  ["a missing page", "/nowhere"],
] as const;

for (const [name, path] of PAGES) {
  test(`${name}: opens without a login, fits the screen, is accessible`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

const SHEETS = [
  ["Book a practice interview", "Amara Okafor"],
  ["See what's missing", "Sofia Marchetti"],
] as const;

for (const [name, studentName] of SHEETS) {
  test(`the "${name}" sheet is accessible`, async ({ page }) => {
    // Skips the fade-in, which would be measured half-transparent.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const student = await openStudent(page, studentName);
    await student.getByRole("button", { name }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

test("every page carries the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("'strict-dynamic'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("broken addresses get a clear answer", async ({ request }) => {
  const missing = await request.get("/api/nothing/here");
  expect(missing.status()).toBe(404);
  expect((await missing.json()).error.code).toBe("not_found");
  expect((await request.get("/students/%E0%A4%A")).status()).toBeLessThan(500);
  // Pages with a dot in the address are protected like any other.
  const headers = (await request.get("/icon.svg/x")).headers();
  expect(headers["content-security-policy"]).toBeDefined();
});

test("health check reaches the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ status: "ok" });
});
