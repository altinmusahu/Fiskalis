import "server-only";
import { siteUrl } from "@/lib/site-url";
import { env } from "@/server/config/env";
import { getDb } from "@/server/db/client";
import { PaymentsService } from "./payments.service";
import { payrexxClient } from "./payrexx.client";

export const isPaymentConfigured = () => Boolean(env().PAYREXX_API_SECRET);

export const paymentsService = () => {
  const { PAYREXX_INSTANCE: instance, PAYREXX_API_SECRET: apiSecret, PAYREXX_MODE: mode } = env();
  return new PaymentsService(getDb(), instance && apiSecret ? payrexxClient({ instance, apiSecret }) : null, { mode, siteUrl });
};

export { PAYMENT_RULES } from "./payments.config";
export type { BillingState } from "./billing-state";
export { nextReceiptNumber, unreadableEvent, type Billing, type PaymentView, type RefundResult } from "./payments.service";
export { startPaymentSchema } from "./payments.validation";
export { receiptPdf } from "./receipt";
export { isValidSignature, parseEvent } from "./payrexx.webhook";
