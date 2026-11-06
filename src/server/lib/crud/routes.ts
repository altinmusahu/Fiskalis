import "server-only";
import { z, type ZodType } from "zod";
import { staffRoute } from "@/server/auth/route";
import { created, noContent, ok, parseJson, parseParams, parseQuery } from "@/server/lib/http";

/**
 * The service surface the generic handlers call. Declared with method syntax
 * so any `CrudService` subclass fits (inputs are already validated by Zod).
 */
export interface CrudServiceLike {
  list(query: never): Promise<unknown>;
  get(id: string): Promise<unknown>;
  create(input: never): Promise<unknown>;
  update(id: string, input: never): Promise<unknown>;
  delete(id: string): Promise<void>;
}

/** What each module's `index.ts` exports for the route handlers. */
export type CrudModule = {
  service: () => CrudServiceLike;
  /** `response` is only used to document the API (OpenAPI), not to validate. */
  schemas: { create: ZodType; update: ZodType; list: ZodType; response: ZodType };
};

type IdContext = { params: Promise<{ id: string }> };
const idParams = z.object({ id: z.uuid() });

// Always validate input *before* building the service, so bad requests are
// rejected with 400 without touching the database.

/** `GET /api/<resource>` (filters + pagination) and `POST /api/<resource>`. */
export function collectionRoutes({ service, schemas }: CrudModule) {
  return {
    GET: staffRoute(async (req) => {
      const query = parseQuery(req, schemas.list);
      return ok(await service().list(query as never));
    }),
    POST: staffRoute(async (req) => {
      const input = await parseJson(req, schemas.create);
      return created(await service().create(input as never));
    }),
  };
}

/** `GET`, `PATCH` and `DELETE /api/<resource>/:id`. */
export function itemRoutes({ service, schemas }: CrudModule) {
  return {
    GET: staffRoute<IdContext>(async (_req, ctx) => {
      const { id } = parseParams(await ctx.params, idParams);
      return ok(await service().get(id));
    }),
    PATCH: staffRoute<IdContext>(async (req, ctx) => {
      const { id } = parseParams(await ctx.params, idParams);
      const input = await parseJson(req, schemas.update);
      return ok(await service().update(id, input as never));
    }),
    DELETE: staffRoute<IdContext>(async (_req, ctx) => {
      const { id } = parseParams(await ctx.params, idParams);
      await service().delete(id);
      return noContent();
    }),
  };
}
