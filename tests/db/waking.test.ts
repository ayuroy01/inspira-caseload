import { connect, createServer, type AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { createDb } from "@/server/db";
import { resetDemoData } from "@/server/demo/reset";

const WAKING_MS = 3000;

it("resets the demo even while the database is waking up", async () => {
  const address = new URL(process.env.DATABASE_URL ?? "");
  const [host, port] = [address.hostname, Number(address.port || 5432)];

  // Stands in for a sleeping database: it answers, but only after a while.
  const slow = createServer((client) => {
    client.pause();
    setTimeout(() => {
      const database = connect(port, host);
      client.pipe(database).pipe(client);
      client.on("error", () => database.destroy());
      database.on("error", () => client.destroy());
    }, WAKING_MS);
  });
  await new Promise<void>((ready) => slow.listen(0, "127.0.0.1", ready));
  address.hostname = "127.0.0.1";
  address.port = String((slow.address() as AddressInfo).port);

  const db = createDb(address.href);
  try {
    await expect(resetDemoData(db, "2026-12-22")).resolves.toEqual({
      students: 36,
    });
  } finally {
    await db.$disconnect();
    slow.close();
  }
}, 20_000);
