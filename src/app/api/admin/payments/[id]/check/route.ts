import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/payments/{id}/check — compare a payment and its refunds with Payrexx (roles in payments.config.ts). */
export const POST = staffApi<Ctx>(
  async (_req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().checkPayment(viewer, id));
  },
);
