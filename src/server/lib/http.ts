import "server-only";
import { connection, type NextRequest } from "next/server";
import { z, type ZodType } from "zod";
import { mapDatabaseError } from "./db-errors";
import { AppError, ValidationError } from "./errors";

export type ApiSuccess<T> = { data: T };
export type ApiFailure = { error: { code: string; message: string; details?: unknown } };

export const ok = <T>(data: T, init?: ResponseInit) =>
  Response.json({ data } satisfies ApiSuccess<T>, init);
export const created = <T>(data: T) => ok(data, { status: 201 });
export const noContent = () => new Response(null, { status: 204 });

function fail(err: AppError) {
  return Response.json(
    { error: { code: err.code, message: err.message, details: err.details } } satisfies ApiFailure,
    { status: err.status },
  );
}

type Handler<Ctx> = (req: NextRequest, ctx: Ctx) => Promise<Response>;

/**
 * Wraps a route handler: opts it out of build-time prerendering (it talks to
 * the DB / storage) and converts thrown errors into the standard JSON shape.
 */
export function route<Ctx = unknown>(handler: Handler<Ctx>): Handler<Ctx> {
  return async (req, ctx) => {
    await connection();
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof AppError) return fail(err);
      const dbError = mapDatabaseError(err);
      if (dbError) return fail(dbError);
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, err);
      return fail(new AppError("Something went wrong"));
    }
  };
}

function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ValidationError("Invalid request", z.flattenError(result.error));
  return result.data;
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
  return parse(schema, body);
}

export function parseQuery<T>(req: NextRequest, schema: ZodType<T>): T {
  return parse(schema, Object.fromEntries(req.nextUrl.searchParams));
}

export function parseParams<T>(params: unknown, schema: ZodType<T>): T {
  return parse(schema, params);
}
