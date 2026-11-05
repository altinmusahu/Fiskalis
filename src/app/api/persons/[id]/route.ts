import { itemRoutes } from "@/server/lib/crud/routes";
import { personsModule } from "@/server/modules/persons";

/** GET · PATCH · DELETE /api/persons/:id */
export const { GET, PATCH, DELETE } = itemRoutes(personsModule);
