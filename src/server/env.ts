import "server-only";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

/** Reads settings when first needed, so a build never requires secrets. */
export function getEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    // Name the setting but never print its value.
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Missing or invalid settings: ${names.join(", ")}`);
  }
  return result.data;
}
