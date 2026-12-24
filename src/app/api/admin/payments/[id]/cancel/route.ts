import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/payments/{id}/cancel — close an open online payment (own dossiers for advisors). */
export const POST = staffApi<Ctx>(async (_req, ctx, viewer) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  return ok(await adminService().cancelPayment(viewer, id));
});
