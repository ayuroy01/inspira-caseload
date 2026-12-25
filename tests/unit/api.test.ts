import { afterEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { bookSessionSchema, saveReviewSchema } from "@/lib/requests";
import { ApiError, endpoint, readBody } from "@/server/api";

const context = { params: Promise.resolve({}) };
const post = (body: string, type = "application/json") =>
  new Request("http://localhost/api", {
    method: "POST",
    body,
    headers: { "content-type": type },
  });
const answer = async (handler: () => Promise<unknown>) => {
  const response = await endpoint(handler)(post("{}"), context);
  return { status: response.status, body: await response.json() };
};

afterEach(() => vi.restoreAllMocks());

describe("endpoint", () => {
  it("wraps results and known problems the same way everywhere", async () => {
    expect(await answer(async () => ({ id: "1" }))).toEqual({
      status: 200,
      body: { data: { id: "1" } },
    });
    expect(
      await answer(async () => {
        throw new ApiError(404, "not_found", "Gone.");
      }),
    ).toEqual({
      status: 404,
      body: { error: { code: "not_found", message: "Gone." } },
    });
  });

  it("says so when somebody else just removed or added the same thing", async () => {
    const failWith = (code: string) =>
      answer(async () => {
        throw new Prisma.PrismaClientKnownRequestError("Details", {
          code,
          clientVersion: "test",
        });
      });
    expect((await failWith("P2025")).status).toBe(404);
    expect((await failWith("P2003")).status).toBe(404);
    expect((await failWith("P2002")).status).toBe(409);
  });

  it("never leaks the details of an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { status, body } = await answer(async () => {
      throw new Error("password=hunter2");
    });
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("hunter2");
  });
});

describe("readBody", () => {
  const read = (body: string, type?: string) =>
    readBody(post(body, type), saveReviewSchema);

  it("turns away other formats, broken JSON, extra fields and huge bodies", async () => {
    await expect(read("{}", "text/plain")).rejects.toMatchObject({
      status: 415,
    });
    await expect(read("{oops")).rejects.toMatchObject({ status: 400 });
    await expect(read('{"studentId":"x"}')).rejects.toThrow();
    await expect(
      read(JSON.stringify({ note: "a".repeat(100_001) })),
    ).rejects.toMatchObject({ status: 413 });
  });
});

describe("booking input", () => {
  const good = { kind: "CHECK_IN", day: "2027-01-05", time: "09:30" };

  it("accepts a real date and time", () => {
    expect(bookSessionSchema.parse(good)).toEqual(good);
  });

  it.each([
    [{ day: "2027-02-30" }],
    [{ day: "01/05/2027" }],
    [{ day: "9999-99-99" }],
    // What a date box gives for the year "26".
    [{ day: "0026-01-05" }],
    [{ time: "25:00" }],
    [{ kind: "PARTY" }],
  ])("refuses %j", (change) => {
    expect(bookSessionSchema.safeParse({ ...good, ...change }).success).toBe(
      false,
    );
  });
});
