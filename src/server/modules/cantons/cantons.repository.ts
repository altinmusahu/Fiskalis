import "server-only";
import { asc } from "drizzle-orm";
import { cantons } from "@/server/db/schema";
import { BaseRepository } from "@/server/lib/crud/base.repository";

export class CantonsRepository extends BaseRepository<typeof cantons> {
  protected readonly table = cantons;

  protected orderBy() {
    return [asc(cantons.code)];
  }
}
