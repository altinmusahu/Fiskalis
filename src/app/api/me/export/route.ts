import { authedRoute } from "@/server/auth/route";
import { meService } from "@/server/modules/me";

/** GET /api/me/export — all your data as a JSON file (nLPD right of access). Files are listed, not included. */
export const GET = authedRoute(async (_req, _ctx, user) => {
  const data = await meService().exportData(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="fiskalis-data-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});
