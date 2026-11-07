import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/payments/{id}/refund — mark a paid payment as refunded (admins). */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    void req;
    return ok(await adminService().refundPayment(viewer, id));
  },
  { admin: true },
);
