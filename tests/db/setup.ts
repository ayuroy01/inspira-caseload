import { execFileSync } from "node:child_process";
import { config } from "dotenv";

/** Uses its own database next to the local one, and never a remote server. */
export default function setup() {
  config({ path: ".env.local", quiet: true });
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("Database tests only run against a local database.");
  }
  url.pathname = "/caseload_test";
  process.env.DATABASE_URL = url.href;
  process.env.DATABASE_URL_UNPOOLED = url.href;
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "pipe" });
}
