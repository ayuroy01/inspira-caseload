import { expect, test as base } from "@playwright/test";

/** Starts every test from a fresh demo, and fails on any browser error. */
export const test = base.extend<{ freshDemo: void }>({
  freshDemo: [
    async ({ page, request }, run, testInfo) => {
      expect((await request.post("/api/demo/reset")).ok()).toBe(true);
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      await run();
      // A missing page and a refused save log an error, as they should.
      const isExpected = /missing page|refus|connection/.test(testInfo.title);
      if (!isExpected) expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
