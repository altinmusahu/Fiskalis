import "server-only";
import type { NextRequest } from "next/server";
import { LANGUAGES, type Language } from "@/server/db/schema";
import { currentTaxYear, parseTaxYear, TAX_YEAR_COOKIE, TAX_YEAR_HEADER } from "@/server/modules/me/labels";
import { route } from "@/server/lib/http";
import { authenticate, type SessionUser } from "./session";
import { authenticateStaff } from "./staff-route";

type Handler<Ctx> = (req: NextRequest, ctx: Ctx, user: SessionUser) => Promise<Response>;

/** Route handler that requires a signed-in user (web cookie or mobile Bearer token). */
export function authedRoute<Ctx = unknown>(handler: Handler<Ctx>) {
  return route<Ctx>(async (req, ctx) => handler(req, ctx, await authenticate(req)));
}

/**
 * Raw CRUD endpoints (/api/users, /api/files, …): admins only, and only on the
 * admin host with a staff session (2FA) — never with a client session.
 */
export function staffRoute<Ctx = unknown>(handler: (req: NextRequest, ctx: Ctx) => Promise<Response>) {
  return route<Ctx>(async (req, ctx) => {
    await authenticateStaff(req, { admin: true });
    const res = await handler(req, ctx);
    res.headers.set("Cache-Control", "no-store");
    return res;
  });
}

/** `?lang=fr` if valid, else the user's saved language. */
export function requestLanguage(req: NextRequest, user: SessionUser): Language {
  const q = req.nextUrl.searchParams.get("lang");
  return (LANGUAGES as readonly string[]).includes(q ?? "") ? (q as Language) : user.language;
}

/**
 * Selected tax year: `X-Fiskalis-Year` header (app), else the
 * `fiskalis_tax_year` cookie (web), else the current calendar year.
 */
export function requestTaxYear(req: NextRequest): number {
  return parseTaxYear(req.headers.get(TAX_YEAR_HEADER)) ?? parseTaxYear(req.cookies.get(TAX_YEAR_COOKIE)?.value) ?? currentTaxYear();
}

/** The mobile app sends this header to receive its session token in the response body. */
export const isAppClient = (req: Request) => req.headers.get("x-fiskalis-client") === "app";
