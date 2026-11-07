import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { noContent, ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, userPatchSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };
const params = z.object({ id: z.uuid() });

/** PATCH /api/admin/users/{id} — change the role (signs them out of the admin panel). */
export const PATCH = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, params);
    const { role } = await parseJson(req, userPatchSchema);
    return ok(await adminService().changeRole(viewer, id, role));
  },
  { admin: true },
);

/** DELETE /api/admin/users/{id} — delete the account, its dossiers and its stored files. */
export const DELETE = staffApi<Ctx>(
  async (_req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, params);
    await adminService().deleteUser(viewer, id);
    return noContent();
  },
  { admin: true },
);
