import "server-only";
import { getDb } from "@/server/db/client";
import type { CrudModule } from "@/server/lib/crud/routes";
import { PersonsRepository } from "./persons.repository";
import { PersonsService } from "./persons.service";
import {
  createPersonSchema,
  personResponseSchema,
  listPersonsQuery,
  updatePersonSchema,
} from "./persons.validation";

/** Composition root: wires the repository into the service. Routes import from here. */
export const personsModule = {
  service: () => new PersonsService(new PersonsRepository(getDb())),
  schemas: {
    create: createPersonSchema,
    update: updatePersonSchema,
    list: listPersonsQuery,
    response: personResponseSchema,
  },
} satisfies CrudModule;

export { PersonsRepository, PersonsService };
export * from "./persons.validation";
