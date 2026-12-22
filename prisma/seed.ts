import { COUNSELOR_TIME_ZONE } from "@/lib/config";
import { todayIn } from "@/lib/dates";
import { getDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";
import { getEnv } from "@/server/env";

async function main() {
  const { hostname } = new URL(getEnv().DATABASE_URL);
  const db = getDb();
  try {
    const { students } = await resetDemoData(db, todayIn(COUNSELOR_TIME_ZONE));
    console.log(`Loaded ${students} fictional students into ${hostname}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
