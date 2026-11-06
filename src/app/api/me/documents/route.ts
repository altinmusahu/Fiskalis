import { authedRoute, requestLanguage } from "@/server/auth/route";
import { ValidationError } from "@/server/lib/errors";
import { created, ok, parseParams } from "@/server/lib/http";
import { uploadFieldsSchema, uploadsService } from "@/server/modules/me";

/** GET /api/me/documents?lang=fr — everything the client has sent, newest first. */
export const GET = authedRoute(async (req, _ctx, user) =>
  ok(await uploadsService().listFiles(user.id, requestLanguage(req, user))),
);

/**
 * POST /api/me/documents — multipart/form-data:
 *   checklistItemId: uuid
 *   files: one or more files (each one becomes a page, in order)
 */
export const POST = authedRoute(async (req, _ctx, user) => {
  const form = await req.formData().catch(() => {
    throw new ValidationError("Expected multipart/form-data body");
  });
  const { checklistItemId } = parseParams({ checklistItemId: form.get("checklistItemId") }, uploadFieldsSchema);
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  return created(await uploadsService().upload(user.id, checklistItemId, files));
});
