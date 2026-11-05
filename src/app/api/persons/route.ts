import { collectionRoutes } from "@/server/lib/crud/routes";
import { personsModule } from "@/server/modules/persons";

/** GET /api/persons (list) · POST /api/persons (create) */
export const { GET, POST } = collectionRoutes(personsModule);
