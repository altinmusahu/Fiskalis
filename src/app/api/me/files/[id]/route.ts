import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { parseParams } from "@/server/lib/http";
import { uploadsService } from "@/server/modules/me";

type Ctx = RouteContext<"/api/me/files/[id]">;

/**
 * GET /api/me/files/:id[?download=1] — redirects to a 5-minute link for one
 * of your own files (a page you uploaded, or a document to sign).
 */
export const GET = authedRoute<Ctx>(async (req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  const download = req.nextUrl.searchParams.get("download") === "1";
  const url = await uploadsService().fileUrl(user.id, id, download);
  return Response.redirect(url, 302);
});
