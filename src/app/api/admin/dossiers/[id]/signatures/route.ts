import { z } from "zod";
import { staffApi } from "@/server/auth/staff-route";
import { ValidationError } from "@/server/lib/errors";
import { created, parseParams } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/dossiers/{id}/signatures — multipart `file` (PDF) + `purpose`: send it for signature. */
export const POST = staffApi<Ctx>(
  async (req, ctx, viewer) => {
    const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new ValidationError("Choose a PDF");
    const purpose = z.enum(["tax_return", "mandate", "other"]).safeParse(form?.get("purpose") ?? "tax_return");
    if (!purpose.success) throw new ValidationError("Unknown purpose");
    return created(await adminService().sendForSignature(viewer, id, file, purpose.data));
  }
);
