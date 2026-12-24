import { after } from "next/server";
import { env } from "@/server/config/env";
import { NotFoundError, PayloadTooLargeError, UnauthorizedError } from "@/server/lib/errors";
import { ok, route } from "@/server/lib/http";
import { isValidSignature, parseEvent, paymentsService, unreadableEvent } from "@/server/modules/payments";

const MAX_BODY = 256 * 1024;

/**
 * POST /api/webhooks/payrexx — the only way a payment becomes paid. The body
 * is never stored or logged. Any answer other than 2xx makes Payrexx retry.
 */
export const POST = route(async (req) => {
  const secret = env().PAYREXX_WEBHOOK_SECRET;
  if (!secret) throw new NotFoundError("Page");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw new PayloadTooLargeError();
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > MAX_BODY) throw new PayloadTooLargeError();
  if (!isValidSignature(raw, req.headers.get("x-webhook-signature"), secret)) throw new UnauthorizedError("Invalid signature");

  let event;
  try {
    event = parseEvent(raw);
  } catch {
    throw unreadableEvent();
  }
  if (!event) return ok({ received: true });

  const service = paymentsService();
  const { closeGateways } = await service.handleEvent(event);
  if (closeGateways.length) after(() => service.closeGateways(closeGateways));
  return ok({ received: true });
});
