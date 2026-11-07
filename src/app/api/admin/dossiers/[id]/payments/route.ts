import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson, parseParams } from "@/server/lib/http";
import { adminService, paymentSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/dossiers/{id}/payments — record a payment received outside the app (admins). */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return created(await adminService().recordPayment(viewer, id, await parseJson(req, paymentSchema)));
  },
  { admin: true },
);
