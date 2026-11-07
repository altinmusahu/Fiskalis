import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, pricePlanSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/admin/price-plans/{id} — names, price and active flag. */
export const PUT = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().savePricePlan(viewer, id, await parseJson(req, pricePlanSchema)));
  },
  { admin: true },
);
