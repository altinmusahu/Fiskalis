import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson } from "@/server/lib/http";
import { adminService, newDossierSchema } from "@/server/modules/admin";

/** POST /api/admin/dossiers — open a dossier for an existing client (admins). */
export const POST = staffApi(
  async (req, _ctx, viewer) => created(await adminService().createDossier(viewer, await parseJson(req, newDossierSchema))),
  { admin: true },
);
