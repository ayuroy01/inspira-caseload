import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "./env";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

/** One shared client, kept across hot reloads so connections don't pile up. */
export function getDb(): PrismaClient {
  globalForDb.db ??= createDb(getEnv().DATABASE_URL);
  return globalForDb.db;
}

/**
 * The host pauses the app when nobody is using it, and a connection can die
 * meanwhile. So idle ones are closed first, and nothing waits forever.
 */
export function createDb(connectionString: string): PrismaClient {
  const pool = new Pool({
    connectionString,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
    query_timeout: 10_000,
  });
  attachDatabasePool(pool);
  return new PrismaClient({
    adapter: new PrismaPg(pool),
    // A sleeping database takes longer to wake than the usual 2 seconds.
    transactionOptions: { maxWait: 10_000, timeout: 10_000 },
  });
}
