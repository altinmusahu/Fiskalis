import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, priceItemsSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/admin/dossiers/{id}/price — replace the price lines; no lines = no agreed price. */
export const PUT = staffApi<Ctx>(async (req, ctx, viewer) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  const { items } = await parseJson(req, priceItemsSchema);
  return ok(await adminService().savePrice(viewer, id, items));
});
