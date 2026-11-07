import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/users/{id}/export — all of a person's data as JSON (nLPD access request). */
export const GET = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    void req;
    const data = await adminService().exportUser(viewer, id);
    return new Response(JSON.stringify(data, null, 2), {
      headers: { "content-type": "application/json", "content-disposition": `attachment; filename="fiskalis-export-${id}.json"` },
    });
  },
  { admin: true },
);
