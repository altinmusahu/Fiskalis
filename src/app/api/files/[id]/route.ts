import { fileIdParams, filesService } from "@/server/modules/files";
import { staffRoute } from "@/server/auth/route";
import { noContent, ok, parseParams } from "@/server/lib/http";

type Ctx = RouteContext<"/api/files/[id]">;

/** GET /api/files/:id — metadata + short-lived download URL */
export const GET = staffRoute<Ctx>(async (_req, ctx) => {
  const { id } = parseParams(await ctx.params, fileIdParams);
  return ok(await filesService().get(id));
});

/** DELETE /api/files/:id */
export const DELETE = staffRoute<Ctx>(async (_req, ctx) => {
  const { id } = parseParams(await ctx.params, fileIdParams);
  await filesService().delete(id);
  return noContent();
});
