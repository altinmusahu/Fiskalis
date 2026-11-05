import { collectionRoutes } from "@/server/lib/crud/routes";
import { documentsModule } from "@/server/modules/documents";

/** GET /api/documents (list) · POST /api/documents (create) */
export const { GET, POST } = collectionRoutes(documentsModule);
