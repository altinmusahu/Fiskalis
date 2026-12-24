import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, refundSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/payments/{id}/refund — refund in full or in part, with a reason (roles in payments.config.ts). */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().refundPayment(viewer, id, await parseJson(req, refundSchema)));
  },
);
