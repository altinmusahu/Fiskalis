import { itemRoutes } from "@/server/lib/crud/routes";
import { usersModule } from "@/server/modules/users";

/** GET · PATCH · DELETE /api/users/:id */
export const { GET, PATCH, DELETE } = itemRoutes(usersModule);
