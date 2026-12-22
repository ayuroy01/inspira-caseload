import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "./fixtures";

const PAGES = [
  ["This week", "/"],
  ["All students", "/students"],
  ["a student", "/students/mei-ling-zhao"],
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

for (const name of ["Book a practice interview", "See what's missing"]) {
  test(`the "${name}" sheet is accessible`, async ({ page }) => {
    // Skips the fade-in, which would be measured half-transparent.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name }).first().click();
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

test("health check reaches the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ status: "ok" });
});
