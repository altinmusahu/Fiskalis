import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, dossierPatchSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/admin/dossiers/{id} — status, advisor (admins). The price has its own route. */
export const PATCH = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().updateDossier(viewer, id, await parseJson(req, dossierPatchSchema)));
  }
);
