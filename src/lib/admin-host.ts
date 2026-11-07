/**
 * The admin panel lives on its own host name (ADMIN_HOST, e.g.
 * adminpanel.fiskalis.ch) and nowhere else. Plain module (no "server-only")
 * because the proxy uses it too.
 *
 *  - Production without ADMIN_HOST: the admin panel is switched off.
 *  - Development default: adminpanel.localhost (open http://adminpanel.localhost:3000).
 */
export function adminHost(): string {
  const configured = process.env.ADMIN_HOST?.trim().toLowerCase();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? "" : "adminpanel.localhost";
}

/** "Adminpanel.Fiskalis.ch:443" → "adminpanel.fiskalis.ch" */
export function hostName(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

/** Always the admin host in development, even when .env holds the production ADMIN_HOST. */
const DEV_ADMIN_HOST = "adminpanel.localhost";

export function isAdminHost(host: string | null | undefined): boolean {
  const name = hostName(host);
  if (process.env.NODE_ENV !== "production" && name === DEV_ADMIN_HOST) return true;
  const admin = adminHost();
  return admin !== "" && name === admin;
}

/**
 * Same-origin check for state-changing requests (CSRF defence on top of the
 * SameSite=Strict cookie): the Origin header must be the admin host, over
 * HTTPS in production.
 */
export function isAdminOrigin(origin: string | null | undefined): boolean {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return false;
    return isAdminHost(url.host);
  } catch {
    return false;
  }
}

/**
 * Client IP as seen by the platform's edge proxy: the LAST X-Forwarded-For
 * entry (earlier entries can be forged by the client).
 */
export function edgeClientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  const last = xff?.split(",").map((s) => s.trim()).filter(Boolean).pop();
  return last || headers.get("x-real-ip") || "unknown";
}

/** ADMIN_IP_ALLOWLIST (comma-separated). Empty = every IP may reach the sign-in page. */
export function isAllowedAdminIp(headers: Headers): boolean {
  const list = process.env.ADMIN_IP_ALLOWLIST?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return list.length === 0 || list.includes(edgeClientIp(headers));
}
