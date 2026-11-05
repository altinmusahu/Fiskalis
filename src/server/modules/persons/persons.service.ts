import "server-only";
import type { persons } from "@/server/db/schema";
import { CrudService } from "@/server/lib/crud/base.service";
import type { PersonsRepository } from "./persons.repository";

export class PersonsService extends CrudService<typeof persons> {
  constructor(repo: PersonsRepository) {
    super(repo, "Person");
  }
}
