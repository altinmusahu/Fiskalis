import "server-only";
import { getDb } from "@/server/db/client";
import type { CrudModule } from "@/server/lib/crud/routes";
import { CantonsRepository } from "./cantons.repository";
import { CantonsService } from "./cantons.service";
import {
  createCantonSchema,
  cantonResponseSchema,
  listCantonsQuery,
  updateCantonSchema,
} from "./cantons.validation";

/** Composition root: wires the repository into the service. Routes import from here. */
export const cantonsModule = {
  service: () => new CantonsService(new CantonsRepository(getDb())),
  schemas: {
    create: createCantonSchema,
    update: updateCantonSchema,
    list: listCantonsQuery,
    response: cantonResponseSchema,
  },
} satisfies CrudModule;

export { CantonsRepository, CantonsService };
export * from "./cantons.validation";
