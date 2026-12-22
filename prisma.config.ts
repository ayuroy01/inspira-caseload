import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Real environment variables win over the local file.
config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // The flag lets the script load modules marked "server-only".
    seed: "tsx --conditions=react-server prisma/seed.ts",
  },
  // Migrations need a direct connection, not the pooled one the app uses.
  // Empty is fine for `prisma generate`, which never connects.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
