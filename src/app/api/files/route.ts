import { filesService, listFilesQuery } from "@/server/modules/files";
import { ValidationError } from "@/server/lib/errors";
import { staffRoute } from "@/server/auth/route";
import { created, ok, parseQuery } from "@/server/lib/http";

// Routes are thin: parse/validate input → call the service → shape the response.

/** GET /api/files?page=1&pageSize=20 */
export const GET = staffRoute(async (req) => {
  const query = parseQuery(req, listFilesQuery);
  return ok(await filesService().list(query));
});

/** POST /api/files  (multipart/form-data, field "file") */
export const POST = staffRoute(async (req) => {
  const form = await req.formData().catch(() => {
    throw new ValidationError("Expected multipart/form-data body");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new ValidationError('Missing "file" field');
  return created(await filesService().upload(file));
});
