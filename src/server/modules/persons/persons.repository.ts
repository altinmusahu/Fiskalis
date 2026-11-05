import "server-only";
import { persons } from "@/server/db/schema";
import { BaseRepository } from "@/server/lib/crud/base.repository";

export class PersonsRepository extends BaseRepository<typeof persons> {
  protected readonly table = persons;
}
