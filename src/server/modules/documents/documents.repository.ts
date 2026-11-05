import "server-only";
import { documents } from "@/server/db/schema";
import { BaseRepository } from "@/server/lib/crud/base.repository";

export class DocumentsRepository extends BaseRepository<typeof documents> {
  protected readonly table = documents;
}
