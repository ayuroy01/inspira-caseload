import { NextResponse, type NextRequest } from "next/server";

/**
 * Tells the browser to run only scripts this page sent. Each page load gets a
 * new one-time code, so a script slipped into a note could never run.
 */
export function proxy(request: NextRequest) {
  if (!isReadable(request.nextUrl.pathname)) {
    return new NextResponse("That address isn't right.", { status: 400 });
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  // Next.js reads the code from the request and adds it to its own scripts.
  const headers = new Headers(request.headers);
  headers.set("content-security-policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);
  return response;
}

/** An address can hold broken codes, such as "%E0%A4", that mean nothing. */
function isReadable(path: string): boolean {
  try {
    decodeURIComponent(path);
    return true;
  } catch {
    return false;
  }
}

// Every page, including ones that don't exist. Not data, scripts or images.
export const config = {
  matcher: ["/((?!api/|_next/static/|_next/image|icon.svg$).*)"],
};
