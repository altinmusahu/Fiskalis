import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { route } from "@/server/lib/http";

/** GET /api/health — used by Railway's healthcheck. Fails if the DB is unreachable. */
export const GET = route(async () => {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok", db: "up" });
  } catch (err) {
    console.error("[health] database check failed", err);
    return Response.json({ status: "error", db: "down" }, { status: 503 });
  }
});
