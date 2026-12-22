import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "./env";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

/** One shared client, kept across hot reloads so connections don't pile up. */
export function getDb(): PrismaClient {
  globalForDb.db ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }),
  });
  return globalForDb.db;
}
