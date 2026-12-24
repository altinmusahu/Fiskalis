import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, cancellationDecisionSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/dossiers/{id}/cancellation — approve (cancels the dossier; admins can refund) or decline. */
export const POST = staffApi<Ctx>(async (req, ctx, viewer) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  return ok(await adminService().decideCancellation(viewer, id, await parseJson(req, cancellationDecisionSchema)));
});
