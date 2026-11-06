import "server-only";
import type { NextRequest } from "next/server";
import { LANGUAGES, type Language } from "@/server/db/schema";
import { route } from "@/server/lib/http";
import { authenticate, requireRole, type SessionUser } from "./session";

type Handler<Ctx> = (req: NextRequest, ctx: Ctx, user: SessionUser) => Promise<Response>;

/** Route handler that requires a signed-in user (web cookie or mobile Bearer token). */
export function authedRoute<Ctx = unknown>(handler: Handler<Ctx>) {
  return route<Ctx>(async (req, ctx) => handler(req, ctx, await authenticate(req)));
}

/** Route handler for staff only (admin, and optionally advisors). */
export function staffRoute<Ctx = unknown>(handler: (req: NextRequest, ctx: Ctx) => Promise<Response>) {
  return route<Ctx>(async (req, ctx) => {
    await requireRole(req, "admin");
    return handler(req, ctx);
  });
}

/** `?lang=fr` if valid, else the user's saved language. */
export function requestLanguage(req: NextRequest, user: SessionUser): Language {
  const q = req.nextUrl.searchParams.get("lang");
  return (LANGUAGES as readonly string[]).includes(q ?? "") ? (q as Language) : user.language;
}

/** The mobile app sends this header to receive its session token in the response body. */
export const isAppClient = (req: Request) => req.headers.get("x-fiskalis-client") === "app";
