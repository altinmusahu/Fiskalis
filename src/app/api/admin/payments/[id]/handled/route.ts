import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/payments/{id}/handled — take it off the "needs attention" list (admins). */
export const POST = staffApi<Ctx>(
  async (_req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().markPaymentHandled(viewer, id));
  },
  { admin: true },
);
