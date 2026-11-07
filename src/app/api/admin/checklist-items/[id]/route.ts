import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { adminService, reviewSchema } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/checklist-items/{id} — validate, ask to redo (with a note), not needed this year, reopen. */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    return ok(await adminService().reviewItem(viewer, id, await parseJson(req, reviewSchema)));
  }
);
