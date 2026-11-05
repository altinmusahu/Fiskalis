import "server-only";
import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  isNull,
  type InferInsertModel,
  type InferSelectModel,
  type SQL,
} from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { DbExecutor } from "@/server/db/client";

/** Any table built with `...baseColumns`. */
export type CrudTable = PgTable & { id: PgColumn; createdAt: PgColumn };

export type Row<T extends CrudTable> = InferSelectModel<T>;
export type Insert<T extends CrudTable> = InferInsertModel<T>;
// System columns are stripped by the Zod schemas before input reaches a service.
export type Update<T extends CrudTable> = Partial<Insert<T>>;

/** Equality filters keyed by column name. `null` matches `IS NULL`, `undefined` is ignored. */
export type Filters<T extends CrudTable> = { [K in keyof Row<T>]?: Row<T>[K] | null };

export type ListOptions<T extends CrudTable> = {
  filters?: Filters<T>;
  limit: number;
  offset: number;
};

/**
 * Generic data access for one table. Module repositories extend this and add
 * their own query methods; nothing outside a repository builds SQL.
 */
export abstract class BaseRepository<T extends CrudTable> {
  protected abstract readonly table: T;

  constructor(protected readonly db: DbExecutor) {}

  /** Same repository bound to another executor, e.g. a transaction. */
  withExecutor(db: DbExecutor): this {
    const Ctor = this.constructor as new (db: DbExecutor) => this;
    return new Ctor(db);
  }

  /** Default sort for `list()`. Override per repository. */
  protected orderBy(): SQL[] {
    return [desc(this.table.createdAt), desc(this.table.id)];
  }

  protected buildWhere(filters?: Filters<T>): SQL | undefined {
    if (!filters) return undefined;
    const columns = getTableColumns(this.table) as Record<string, PgColumn>;
    const conditions = Object.entries(filters)
      .filter(([key, value]) => value !== undefined && key in columns)
      .map(([key, value]) => (value === null ? isNull(columns[key]) : eq(columns[key], value)));
    return conditions.length ? and(...conditions) : undefined;
  }

  async findById(id: string): Promise<Row<T> | undefined> {
    const [row] = await this.db
      .select()
      .from(this.table as PgTable)
      .where(eq(this.table.id, id))
      .limit(1);
    return row as Row<T> | undefined;
  }

  async list({ filters, limit, offset }: ListOptions<T>): Promise<{ items: Row<T>[]; total: number }> {
    const where = this.buildWhere(filters);
    const [items, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(this.table as PgTable)
        .where(where)
        .orderBy(...this.orderBy())
        .limit(limit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(this.table as PgTable)
        .where(where),
    ]);
    return { items: items as Row<T>[], total };
  }

  async create(data: Insert<T>): Promise<Row<T>> {
    const [row] = await this.db
      .insert(this.table as PgTable)
      .values(data as never)
      .returning();
    return row as Row<T>;
  }

  async update(id: string, data: Update<T>): Promise<Row<T> | undefined> {
    const [row] = await this.db
      .update(this.table as PgTable)
      .set(data as never)
      .where(eq(this.table.id, id))
      .returning();
    return row as Row<T> | undefined;
  }

  async delete(id: string): Promise<Row<T> | undefined> {
    const [row] = await this.db.delete(this.table as PgTable).where(eq(this.table.id, id)).returning();
    return row as Row<T> | undefined;
  }
}
