import "server-only";
import { z } from "zod";
import { ServiceUnavailableError } from "@/server/lib/errors";

/** Payrexx REST API v1.19 (https://developers.payrexx.com/reference). The only file that calls it. */
const BASE_URL = "https://api.payrexx.com/v1.19";

/** Two calls must fit in the 20 s that Payrexx waits for a webhook answer. */
const READ_TIMEOUT = 7_000;
const WRITE_TIMEOUT = 15_000;

/** Carries a short code only: never the request, the response or the API secret. */
export class PayrexxError extends ServiceUnavailableError {
  constructor(
    public readonly reason: string,
    /** Payrexx's own code, e.g. "not_refundable". */
    public readonly detail: string | null = null,
  ) {
    super("The payment service can't be reached right now. Please try again.");
  }
}

const gatewaySchema = z.object({ id: z.number().int(), status: z.string(), link: z.string().optional() });
const transactionSchema = z.object({
  id: z.number().int(),
  uuid: z.string().min(1),
  status: z.string(),
  /** Centimes; negative for a refund. */
  amount: z.number().int(),
  referenceId: z.string().nullish(),
  mode: z.string().nullish(),
  time: z.string().nullish(),
  originalTransactionUuid: z.union([z.string(), z.number()]).nullish(),
  payment: z.object({ brand: z.string().nullish() }).nullish(),
  // The API documents currencyAlpha3, the webhook currency.
  invoice: z.object({ currencyAlpha3: z.string().nullish(), currency: z.string().nullish(), refundedAmount: z.number().int().nullish() }).nullish(),
});

export type PayrexxTransaction = {
  uuid: string;
  status: string;
  amountCents: number;
  currency: string | null;
  referenceId: string | null;
  mode: string | null;
  time: string | null;
  brand: string | null;
  /** Set on refunds: the payment they belong to. */
  originalUuid: string | null;
  /** Centimes refunded so far, on a payment that was refunded. */
  refundedCents: number | null;
};

const refundSchema = z.object({ uuid: z.string().nullish(), status: z.string() });

export type NewGateway = {
  amountCents: number;
  referenceId: string;
  purpose: string;
  methods: readonly string[];
  language: string;
  validityMinutes: number;
  successUrl: string;
  failedUrl: string;
  cancelUrl: string;
};

export interface PayrexxApi {
  createGateway(input: NewGateway): Promise<{ id: string; link: string }>;
  /** Null if the gateway no longer exists. */
  gatewayStatus(id: string): Promise<string | null>;
  deleteGateway(id: string): Promise<void>;
  transaction(uuid: string): Promise<PayrexxTransaction>;
  /** There is no idempotency key: never call it again after a timeout. */
  refund(uuid: string, amountCents: number): Promise<{ uuid: string | null; status: string }>;
}

/** Payrexx clearly refused. Anything else (timeout, server error) may still have worked. */
export const isRefusal = (err: unknown): err is PayrexxError =>
  err instanceof PayrexxError && (err.reason === "rejected" || (/^http_4\d\d$/.test(err.reason) && err.reason !== "http_408"));

export function payrexxClient(config: { instance: string; apiSecret: string }, request: typeof fetch = fetch): PayrexxApi {
  async function call(method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<unknown> {
    let res: Response;
    try {
      res = await request(`${BASE_URL}${path}?instance=${encodeURIComponent(config.instance)}`, {
        method,
        headers: { "X-API-KEY": config.apiSecret, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(method === "GET" ? READ_TIMEOUT : WRITE_TIMEOUT),
        redirect: "error",
      });
    } catch {
      throw new PayrexxError("network");
    }
    if (!res.ok) {
      const error = (await res.json().catch(() => null)) as { reason?: unknown } | null;
      const detail = typeof error?.reason === "string" && /^[a-z_]{1,40}$/.test(error.reason) ? error.reason : null;
      throw new PayrexxError(`http_${res.status}`, detail);
    }
    let json: { status?: unknown; data?: unknown };
    try {
      json = (await res.json()) as typeof json;
    } catch {
      throw new PayrexxError("invalid_response");
    }
    if (json?.status !== "success") throw new PayrexxError("rejected");
    return Array.isArray(json.data) ? json.data[0] : json.data;
  }

  function read<T>(schema: z.ZodType<T>, value: unknown): T {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new PayrexxError("invalid_response");
    return parsed.data;
  }

  return {
    async createGateway(input) {
      const gateway = read(gatewaySchema, await call("POST", "/Gateway/", {
        amount: input.amountCents,
        currency: "CHF",
        referenceId: input.referenceId,
        purpose: input.purpose,
        pm: input.methods,
        language: input.language,
        validity: input.validityMinutes,
        skipResultPage: true,
        successRedirectUrl: input.successUrl,
        failedRedirectUrl: input.failedUrl,
        cancelRedirectUrl: input.cancelUrl,
      }));
      if (!isPayrexxLink(gateway.link)) throw new PayrexxError("invalid_link");
      return { id: String(gateway.id), link: gateway.link };
    },
    async gatewayStatus(id) {
      try {
        return read(gatewaySchema, await call("GET", `/Gateway/${encodeURIComponent(id)}/`)).status;
      } catch (err) {
        if (err instanceof PayrexxError && err.reason === "http_404") return null;
        throw err;
      }
    },
    async deleteGateway(id) {
      try {
        await call("DELETE", `/Gateway/${encodeURIComponent(id)}/`);
      } catch (err) {
        if (!(err instanceof PayrexxError && err.reason === "http_404")) throw err;
      }
    },
    async transaction(uuid) {
      const t = read(transactionSchema, await call("GET", `/Transaction/uuid:${encodeURIComponent(uuid)}/`));
      return {
        uuid: t.uuid,
        status: t.status,
        amountCents: t.amount,
        currency: t.invoice?.currencyAlpha3 ?? t.invoice?.currency ?? null,
        referenceId: t.referenceId ?? null,
        mode: t.mode ?? null,
        time: t.time ?? null,
        brand: t.payment?.brand ?? null,
        originalUuid: t.originalTransactionUuid ? String(t.originalTransactionUuid) : null,
        refundedCents: t.invoice?.refundedAmount == null ? null : Math.abs(t.invoice.refundedAmount),
      };
    },
    async refund(uuid, amountCents) {
      const r = read(refundSchema, await call("POST", `/Transaction/uuid:${encodeURIComponent(uuid)}/refund/`, { amount: amountCents }));
      return { uuid: r.uuid ?? null, status: r.status };
    },
  };
}

function isPayrexxLink(link: string | undefined): link is string {
  if (!link || !URL.canParse(link)) return false;
  const url = new URL(link);
  return url.protocol === "https:" && url.hostname.endsWith(".payrexx.com");
}
