import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/users/{id}/reset-2fa — lost phone: they set up the authenticator again on next sign-in. */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    void req;
    return ok(await adminService().resetTwoFactor(viewer, id));
  },
  { admin: true },
);
