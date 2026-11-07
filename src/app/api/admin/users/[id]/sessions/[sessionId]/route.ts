import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { noContent, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string; sessionId: string }> };

/** DELETE /api/admin/users/{id}/sessions/{sessionId} — sign one device out. */
export const DELETE = staffApi<Ctx>(
  async (_req, ctx, viewer) => {
    const { id, sessionId } = parseParams(await ctx.params, z.object({ id: z.uuid(), sessionId: z.uuid() }));
    await adminService().revokeSession(viewer, id, sessionId);
    return noContent();
  },
  { admin: true },
);
