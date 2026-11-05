import { numeric, timestamp, uuid } from "drizzle-orm/pg-core";

/** Columns shared by every table. Spread into a table definition: `...baseColumns`. */
export const baseColumns = {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Monetary amount. Drizzle returns numerics as strings to avoid float rounding. */
export const money = () => numeric({ precision: 14, scale: 2 });

/** Timestamp with time zone (all timestamps in this schema use it). */
export const tstz = () => timestamp({ withTimezone: true });

/** E.164 phone number, e.g. +41791234567. */
export const E164_REGEX = "^\\+[1-9][0-9]{7,14}$";
