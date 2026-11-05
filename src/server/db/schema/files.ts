import { bigint, index, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns } from "./_columns";

/** Metadata for objects stored in the S3 bucket. The bytes live in storage, not Postgres. */
export const files = pgTable(
  "files",
  {
    ...baseColumns,
    key: text("key").notNull(),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
  },
  (t) => [uniqueIndex("files_key_uq").on(t.key), index("files_created_at_idx").on(t.createdAt)],
);

export type FileRow = typeof files.$inferSelect;
export type NewFileRow = typeof files.$inferInsert;
