import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/config/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
/** Anything a repository can run queries on: the root db or an open transaction. */
export type DbExecutor = Database | Transaction;

// Reuse the pool across hot reloads in dev so we don't exhaust connections.
const globalForDb = globalThis as unknown as { __pgPool?: Pool; __db?: Database };

export function getDb(): Database {
  if (globalForDb.__db) return globalForDb.__db;

  const pool =
    globalForDb.__pgPool ??
    new Pool({ connectionString: env().DATABASE_URL, max: env().DATABASE_POOL_MAX });
  const db = drizzle(pool, { schema, casing: "snake_case" });

  globalForDb.__pgPool = pool;
  globalForDb.__db = db;
  return db;
}

/** Run several repository calls atomically: `withTransaction(tx => repo.withExecutor(tx).create(...))`. */
export function withTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return getDb().transaction(fn);
}
