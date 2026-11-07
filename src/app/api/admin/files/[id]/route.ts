import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/files/{id}[?download=1] — 302 to a 60-second link to a client file. Only files of dossiers the viewer may open; every view/download is logged; quarantined files are refused. */
export const GET = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    const url = await adminService().fileUrl(viewer, id, req.nextUrl.searchParams.get("download") === "1");
    return new Response(null, { status: 302, headers: { location: url } });
  }
);
