import "server-only";
import { count, desc, eq } from "drizzle-orm";
import type { DbExecutor } from "@/server/db/client";
import { files, type FileRow, type NewFileRow } from "@/server/db/schema";

/**
 * Repository: the only layer that talks to the database for this module.
 * No business rules here — just queries. Returns rows or `undefined`.
 */
export class FilesRepository {
  constructor(private readonly db: DbExecutor) {}

  /** Same repository bound to a transaction (see `withTransaction`). */
  withExecutor(db: DbExecutor) {
    return new FilesRepository(db);
  }

  async findById(id: string): Promise<FileRow | undefined> {
    const [row] = await this.db.select().from(files).where(eq(files.id, id)).limit(1);
    return row;
  }

  async list({ limit, offset }: { limit: number; offset: number }) {
    const [items, [{ total }]] = await Promise.all([
      this.db.select().from(files).orderBy(desc(files.createdAt)).limit(limit).offset(offset),
      this.db.select({ total: count() }).from(files),
    ]);
    return { items, total };
  }

  async create(data: NewFileRow): Promise<FileRow> {
    const [row] = await this.db.insert(files).values(data).returning();
    return row;
  }

  async deleteById(id: string): Promise<FileRow | undefined> {
    const [row] = await this.db.delete(files).where(eq(files.id, id)).returning();
    return row;
  }
}
