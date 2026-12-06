/** Separate, optional worker process. The web app never sends a push directly. */
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/server/db/schema";
import { processNextNotification } from "./delivery-worker";
import { expoPushProvider } from "./expo-push";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");
  const pool = new Pool({ connectionString, max: 2 });
  const db = drizzle(pool, { schema, casing: "snake_case" });
  const provider = expoPushProvider(process.env.EXPO_PUSH_ACCESS_TOKEN?.trim() || undefined);
  let stopping = false;
  const stop = () => { stopping = true; };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    while (!stopping) {
      try {
        // One request at a time, capped well below Expo's project rate limit.
        await sleep(await processNextNotification(db, provider) ? 250 : 3_000);
      } catch (error) {
        // Query/transport error details may contain push tokens or credentials.
        console.error("[notifications] Worker will retry", error instanceof Error ? error.name : "Error");
        await sleep(5_000);
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("[notifications] Worker could not start; check its environment");
  process.exitCode = 1;
});
