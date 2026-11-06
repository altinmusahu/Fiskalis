import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { noContent, parseParams } from "@/server/lib/http";
import { uploadsService } from "@/server/modules/me";

type Ctx = RouteContext<"/api/me/documents/[id]">;

/** DELETE /api/me/documents/:id — remove a document you sent (not once it's validated). */
export const DELETE = authedRoute<Ctx>(async (_req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  await uploadsService().deleteDocument(user.id, id);
  return noContent();
});
