import { itemRoutes } from "@/server/lib/crud/routes";
import { cantonsModule } from "@/server/modules/cantons";

/** GET · PATCH · DELETE /api/cantons/:id */
export const { GET, PATCH, DELETE } = itemRoutes(cantonsModule);
