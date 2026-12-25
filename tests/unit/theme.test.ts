import { describe, expect, it } from "vitest";
import { readTheme } from "@/lib/theme";

describe("readTheme", () => {
  it("is dark only for the exact word", () => {
    expect(readTheme("dark")).toBe("dark");
  });

  it("is light for anything else", () => {
    for (const value of [undefined, "", "light", "Dark", "dark ", "1"]) {
      expect(readTheme(value)).toBe("light");
    }
  });
});
