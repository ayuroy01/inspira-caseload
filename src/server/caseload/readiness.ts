import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { shortReadiness } from "@/lib/application/summary";
import type { IsoDate } from "@/lib/dates";
import { applicationInclude, toApplication } from "./application";
import { resolveFacts } from "./snapshot";

/**
 * How far each application is, by student id. Reads every draft, so it's only
 * asked for the students on one page.
 */
export async function readinessOf(
  db: PrismaClient,
  ids: string[],
  today: IsoDate,
): Promise<Record<string, string>> {
  const rows = await db.student.findMany({
    where: { id: { in: ids } },
    include: { ...applicationInclude, facts: true },
  });
  return Object.fromEntries(
    rows.map((row) => [
      row.id,
      shortReadiness(toApplication(row, resolveFacts(row.facts, today), today)),
    ]),
  );
}
