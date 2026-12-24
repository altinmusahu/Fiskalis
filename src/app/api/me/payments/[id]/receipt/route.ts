import { z } from "zod";
import { getAppDictionary } from "@/i18n/app";
import { authedRoute, requestLanguage } from "@/server/auth/route";
import { parseParams } from "@/server/lib/http";
import { paymentsService, receiptPdf } from "@/server/modules/payments";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/me/payments/{id}/receipt?lang=fr — PDF receipt of a payment received. */
export const GET = authedRoute<Ctx>(async (req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  const data = await paymentsService().receipt(user.id, id);
  const { pay } = await getAppDictionary(requestLanguage(req, user));
  return new Response(Buffer.from(await receiptPdf(data, pay)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Fiskalis-${data.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
