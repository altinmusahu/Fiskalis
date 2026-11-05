import { collectionRoutes } from "@/server/lib/crud/routes";
import { cantonsModule } from "@/server/modules/cantons";

/** GET /api/cantons (list) · POST /api/cantons (create) */
export const { GET, POST } = collectionRoutes(cantonsModule);
