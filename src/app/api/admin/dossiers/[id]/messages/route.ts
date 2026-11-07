import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson, parseParams } from "@/server/lib/http";
import { adminService, staffMessageSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/dossiers/{id}/messages — reply to the client. */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    const { body } = await parseJson(req, staffMessageSchema);
    return created(await adminService().sendMessage(viewer, id, body));
  }
);
