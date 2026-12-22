import { afterEach, describe, expect, it, vi } from "vitest";
import { getEnv } from "@/server/env";

afterEach(() => vi.unstubAllEnvs());

describe("getEnv", () => {
  it("accepts a Postgres address", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@localhost:5434/app");
    expect(getEnv().DATABASE_URL).toContain("localhost:5434");
  });

  it("names a missing setting", () => {
    vi.stubEnv("DATABASE_URL", undefined);
    expect(() => getEnv()).toThrow("DATABASE_URL");
  });

  it("never prints a bad value, which could be a secret", () => {
    vi.stubEnv("DATABASE_URL", "mysql://admin:hunter2@example.com/app");
    expect(() => getEnv()).toThrow(
      /^Missing or invalid settings: DATABASE_URL$/,
    );
  });
});
