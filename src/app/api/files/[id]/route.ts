import { fileIdParams, filesService } from "@/server/modules/files";
import { noContent, ok, parseParams, route } from "@/server/lib/http";

type Ctx = RouteContext<"/api/files/[id]">;

/** GET /api/files/:id — metadata + short-lived download URL */
export const GET = route<Ctx>(async (_req, ctx) => {
  const { id } = parseParams(await ctx.params, fileIdParams);
  return ok(await filesService().get(id));
});

/** DELETE /api/files/:id */
export const DELETE = route<Ctx>(async (_req, ctx) => {
  const { id } = parseParams(await ctx.params, fileIdParams);
  await filesService().delete(id);
  return noContent();
});
