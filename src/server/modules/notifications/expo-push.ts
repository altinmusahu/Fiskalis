import "server-only";

const EXPO_API = "https://exp.host/--/api/v2/push";
const copy = {
  en: "You have a new update in Fiskalis.",
  fr: "Vous avez une nouvelle mise à jour dans Fiskalis.",
  de: "In Fiskalis gibt es eine neue Mitteilung für Sie.",
  it: "Hai un nuovo aggiornamento in Fiskalis.",
};

export function pushPayload(token: string, notificationId: string, language: keyof typeof copy) {
  return {
    to: token,
    title: "Fiskalis",
    body: copy[language],
    // The app must resolve this against the authenticated recipient's feed.
    data: { notificationId },
    ttl: 3600,
  };
}

type Failure = { status: "error"; code: string; retryable: boolean };
export type PushResult<T> = { status: "ok"; value: T } | Failure;
type Payload = ReturnType<typeof pushPayload>;

export interface PushProvider {
  send(payload: Payload): Promise<PushResult<string>>;
  receipt(ticketId: string): Promise<PushResult<"accepted" | "pending">>;
}

const failure = (code: string, retryable = false): Failure => ({ status: "error", code, retryable });
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? value as Record<string, unknown> : {};

function providerFailure(item: unknown) {
  const code = object(object(item).details).error ?? object(item).code;
  switch (code) {
    case "DeviceNotRegistered":
    case "InvalidCredentials":
    case "MismatchSenderId":
    case "MessageTooBig":
      return failure(code);
    case "MessageRateExceeded":
    case "TOO_MANY_REQUESTS":
    case "PUSH_TOO_MANY_EXPERIENCE_IDS":
      return failure(code, code !== "PUSH_TOO_MANY_EXPERIENCE_IDS");
    default:
      return failure("EXPO_PROVIDER_REJECTED");
  }
}

export function expoPushProvider(accessToken?: string, request: typeof fetch = fetch): PushProvider {
  async function call(path: string, payload: unknown): Promise<PushResult<Record<string, unknown>>> {
    let response: Response;
    try {
      response = await request(`${EXPO_API}/${path}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      return failure("EXPO_NETWORK_ERROR", true);
    }
    if (!response.ok) return failure(`EXPO_HTTP_${response.status}`, response.status === 429 || response.status >= 500);
    let result: Record<string, unknown>;
    try {
      result = object(await response.json());
    } catch {
      return failure("EXPO_INVALID_RESPONSE", true);
    }
    if (Array.isArray(result.errors) && result.errors.length) return providerFailure(result.errors[0]);
    return { status: "ok", value: result };
  }

  return {
    async send(payload) {
      const result = await call("send", [payload]);
      if (result.status === "error") return result;
      const item = object(Array.isArray(result.value.data) ? result.value.data[0] : result.value.data);
      if (item.status === "error") return providerFailure(item);
      if (item.status !== "ok" || typeof item.id !== "string" || !item.id) return failure("EXPO_INVALID_TICKET", true);
      return { status: "ok", value: item.id };
    },
    async receipt(ticketId) {
      const result = await call("getReceipts", { ids: [ticketId] });
      if (result.status === "error") return result;
      if (!result.value.data || typeof result.value.data !== "object") return failure("EXPO_INVALID_RESPONSE", true);
      const item = object(object(result.value.data)[ticketId]);
      if (item.status === "error") return providerFailure(item);
      return { status: "ok", value: item.status === "ok" ? "accepted" : "pending" };
    },
  };
}
