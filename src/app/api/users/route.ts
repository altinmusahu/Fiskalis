import { collectionRoutes } from "@/server/lib/crud/routes";
import { usersModule } from "@/server/modules/users";

/** GET /api/users (list) · POST /api/users (create) */
export const { GET, POST } = collectionRoutes(usersModule);
