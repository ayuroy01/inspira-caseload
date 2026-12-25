import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { ApiError, notFound } from "@/server/api";

export type Tx = Prisma.TransactionClient;

export const invalid = (message: string) =>
  new ApiError(400, "invalid_input", message);

/**
 * Changes to one student take turns. Two tabs saving at once can't both take
 * the last free place, or leave tasks that don't match the work. For the same
 * field, the last save wins.
 */
export async function oneAtATime<T>(
  db: PrismaClient,
  studentId: string,
  change: (tx: Tx) => Promise<T>,
): Promise<T> {
  return db.$transaction(async (tx) => {
    const found = await tx.$queryRaw<unknown[]>`
      SELECT 1 FROM "Student" WHERE "id" = ${studentId} FOR UPDATE`;
    if (found.length === 0) throw notFound("student");
    return change(tx);
  });
}
