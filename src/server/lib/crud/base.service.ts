import "server-only";
import { NotFoundError, ValidationError } from "@/server/lib/errors";
import type { PageQuery } from "@/server/lib/validation";
import type { BaseRepository, CrudTable, Filters, Insert, Row, Update } from "./base.repository";

export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };

/**
 * Standard CRUD on top of a repository. Module services extend this and
 * override `create` / `update` / `delete` (calling `super`) to add business
 * rules, or `toDto` to change the response shape.
 */
export class CrudService<T extends CrudTable, Dto = Row<T>> {
  constructor(
    protected readonly repo: BaseRepository<T>,
    /** Human-readable name used in error messages, e.g. "Bank account". */
    protected readonly resource: string,
  ) {}

  protected toDto(row: Row<T>): Dto {
    return row as unknown as Dto;
  }

  /** Loads a row or throws 404. Use inside services when you need the raw row. */
  protected async findOrFail(id: string): Promise<Row<T>> {
    const row = await this.repo.findById(id);
    if (!row) throw new NotFoundError(this.resource);
    return row;
  }

  async list(query: PageQuery & Filters<T>): Promise<Page<Dto>> {
    const { page, pageSize, ...filters } = query;
    const { items, total } = await this.repo.list({
      filters: filters as unknown as Filters<T>,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return { items: items.map((r) => this.toDto(r)), page, pageSize, total };
  }

  async get(id: string): Promise<Dto> {
    return this.toDto(await this.findOrFail(id));
  }

  async create(input: Insert<T>): Promise<Dto> {
    return this.toDto(await this.repo.create(input));
  }

  async update(id: string, input: Update<T>): Promise<Dto> {
    if (Object.keys(input).length === 0) throw new ValidationError("No fields to update");
    const row = await this.repo.update(id, input);
    if (!row) throw new NotFoundError(this.resource);
    return this.toDto(row);
  }

  async delete(id: string): Promise<void> {
    const row = await this.repo.delete(id);
    if (!row) throw new NotFoundError(this.resource);
  }
}
