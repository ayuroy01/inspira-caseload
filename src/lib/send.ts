export type ApiRequest = {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
};

type Result = { ok: true; data: unknown } | { ok: false; message: string };

/** Calls one of our endpoints. Always answers, even with no connection. */
export async function send({
  method,
  path,
  body,
}: ApiRequest): Promise<Result> {
  try {
    const response = await fetch(path, {
      method,
      headers:
        body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const answer = (await response.json()) as {
      data?: unknown;
      error?: { message: string };
    };
    if (response.ok) return { ok: true, data: answer.data };
    return { ok: false, message: answer.error?.message ?? FAILED };
  } catch {
    return { ok: false, message: FAILED };
  }
}

const FAILED = "That didn't save. Check your connection and try again.";
