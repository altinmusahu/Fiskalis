import { itemRoutes } from "@/server/lib/crud/routes";
import { documentsModule } from "@/server/modules/documents";

/** GET · PATCH · DELETE /api/documents/:id */
export const { GET, PATCH, DELETE } = itemRoutes(documentsModule);
