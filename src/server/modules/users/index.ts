import "server-only";
import { getDb } from "@/server/db/client";
import type { CrudModule } from "@/server/lib/crud/routes";
import { UsersRepository } from "./users.repository";
import { UsersService } from "./users.service";
import {
  createUserSchema,
  userResponseSchema,
  listUsersQuery,
  updateUserSchema,
} from "./users.validation";

/** Composition root: wires the repository into the service. Routes import from here. */
export const usersModule = {
  service: () => new UsersService(new UsersRepository(getDb())),
  schemas: {
    create: createUserSchema,
    update: updateUserSchema,
    list: listUsersQuery,
    response: userResponseSchema,
  },
} satisfies CrudModule;

export { UsersRepository, UsersService };
export * from "./users.validation";
