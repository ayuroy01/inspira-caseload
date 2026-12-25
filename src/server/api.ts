import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";

/** A problem worth telling the visitor about, in words they can use. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string) =>
  new ApiError(404, "not_found", `That ${what} no longer exists.`);

/** Postgres can't store or look up text with a null character in it. */
export const isUnstorable = (text: string) => text.includes("\0");

type Handler<Params> = (request: Request, params: Params) => Promise<unknown>;

/**
 * Wraps an endpoint so every one answers the same way:
 * `{ data }` when it works, `{ error: { code, message } }` when it doesn't.
 */
export function endpoint<
  Params extends Record<string, string | string[]> = Record<string, never>,
>(handler: Handler<Params>) {
  return async (request: Request, context: { params: Promise<Params> }) => {
    try {
      const params = await context.params;
      // Addresses without a variable part have no params at all.
      if (
        Object.values(params ?? {})
          .flat()
          .some(isUnstorable)
      )
        throw notFound("page");
      const data = await handler(request, params);
      return Response.json({ data: data ?? null });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

function errorResponse(error: unknown): Response {
  const reply = (status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status });

  if (error instanceof ApiError) {
    return reply(error.status, error.code, error.message);
  }
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? "Check what you entered.";
    return reply(400, "invalid_input", message);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Somebody else removed the record, or added the same one, just now.
    if (["P2003", "P2025"].includes(error.code)) {
      return reply(404, "not_found", "That no longer exists.");
    }
    if (error.code === "P2002") {
      return reply(409, "conflict", "That's already there. Reload the page.");
    }
  }
  // Details stay in the server log.
  console.error(error);
  return reply(500, "server_error", "Something went wrong. Please try again.");
}

/** Room for a long draft and the ones before it, in any alphabet. */
const MAX_BODY_BYTES = 250_000;

/** Reads a small JSON body and checks it against a schema. */
export async function readBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema>> {
  // Browsers can't send this type from another site without asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new ApiError(415, "not_json", "Send JSON.");
  }
  const text = await readText(request);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, "not_json", "Send JSON.");
  }
  return schema.parse(body);
}

/** Stops as soon as there's too much, whatever size the sender claimed. */
async function readText(request: Request): Promise<string> {
  const decoder = new TextDecoder();
  const reader = request.body?.getReader();
  let text = "";
  let size = 0;
  for (;;) {
    const part = await reader?.read();
    if (!part || part.done) return text + decoder.decode();
    size += part.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader?.cancel();
      throw new ApiError(
        413,
        "too_large",
        "That's too much text to save at once.",
      );
    }
    text += decoder.decode(part.value, { stream: true });
  }
}
