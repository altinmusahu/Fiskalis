import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, documentTypeSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/admin/document-types/{id} — labels and rules ("Save rule"). */
export const PUT = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().saveDocumentType(viewer, id, await parseJson(req, documentTypeSchema)));
  },
  { admin: true },
);
