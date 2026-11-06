import "server-only";
import { z, type ZodType } from "zod";
import type { CrudModule } from "@/server/lib/crud/routes";
import { pageQuery } from "@/server/lib/validation";
import { cantonsModule } from "@/server/modules/cantons";
import { documentsModule } from "@/server/modules/documents";
import { personsModule } from "@/server/modules/persons";
import { usersModule } from "@/server/modules/users";
import { clientPaths, securitySchemes } from "./client-paths";

/**
 * OpenAPI 3.1 document for the API, generated from the same Zod schemas the
 * routes validate with, so the docs can't drift from the real validation.
 *
 * Adding a CRUD resource: add one entry to `crudResources` below.
 */

type JsonSchema = Record<string, unknown>;

// ── Zod → JSON Schema ──────────────────────────────────────────────────────

function toJsonSchema(schema: ZodType, io: "input" | "output"): JsonSchema {
  const json = z.toJSONSchema(schema, {
    io,
    unrepresentable: "any",
    override: (ctx) => {
      // Dates are serialized by Response.json as ISO strings.
      const def = (ctx.zodSchema as { _zod: { def: { type: string } } })._zod.def;
      if (def.type === "date") {
        ctx.jsonSchema.type = "string";
        ctx.jsonSchema.format = "date-time";
      }
    },
  }) as JsonSchema;
  delete json.$schema;
  return json;
}

/** Turns an object schema (list query) into OpenAPI query parameters. */
function queryParameters(schema: ZodType) {
  const json = toJsonSchema(schema, "input") as {
    properties?: Record<string, JsonSchema>;
    required?: string[];
  };
  return Object.entries(json.properties ?? {}).map(([name, s]) => ({
    name,
    in: "query",
    required: json.required?.includes(name) && !("default" in s) ? true : undefined,
    schema: s,
  }));
}

// ── Shared pieces ──────────────────────────────────────────────────────────

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ref("ApiError") } },
});

const dataEnvelope = (schema: JsonSchema) => ({
  type: "object",
  required: ["data"],
  properties: { data: schema },
});

const pageEnvelope = (item: JsonSchema) =>
  dataEnvelope({
    type: "object",
    required: ["items", "page", "pageSize", "total"],
    properties: {
      items: { type: "array", items: item },
      page: { type: "integer", minimum: 1 },
      pageSize: { type: "integer", minimum: 1, maximum: 100 },
      total: { type: "integer", minimum: 0 },
    },
  });

const json = (description: string, schema: JsonSchema) => ({
  description,
  content: { "application/json": { schema } },
});

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};

const commonErrors = {
  "400": errorResponse("Invalid input (validation error or constraint violation)"),
  "500": errorResponse("Unexpected server error"),
};

// ── CRUD resources ─────────────────────────────────────────────────────────

type CrudResource = {
  path: string;
  tag: string;
  /** Singular name used in summaries, e.g. "user". */
  noun: string;
  description: string;
  module: CrudModule;
};

const crudResources: CrudResource[] = [
  {
    path: "users",
    tag: "Users",
    noun: "user",
    description: "Login accounts (client, advisor, admin). Login is by SMS code to `phone` (E.164).",
    module: usersModule,
  },
  {
    path: "persons",
    tag: "Persons",
    noun: "person",
    description: "Household members: the client (self), spouse and children.",
    module: personsModule,
  },
  {
    path: "cantons",
    tag: "Cantons",
    noun: "canton",
    description: "The 26 Swiss cantons (reference data, seeded by migration).",
    module: cantonsModule,
  },
  {
    path: "documents",
    tag: "Documents",
    noun: "document",
    description:
      "One scanned document per checklist item. Pages and the merged PDF are stored in `files`.",
    module: documentsModule,
  },
];

function crudPaths(r: CrudResource, schemaName: string) {
  const item = ref(schemaName);
  return {
    [`/api/${r.path}`]: {
      get: {
        tags: [r.tag],
        summary: `List ${r.noun}s (admin)`,
        description: "Paginated. Every filter is an exact match.",
        operationId: `list_${r.path}`,
        parameters: queryParameters(r.module.schemas.list),
        responses: { "200": json("A page of results", pageEnvelope(item)), ...commonErrors },
      },
      post: {
        tags: [r.tag],
        summary: `Create a ${r.noun}`,
        operationId: `create_${r.path}`,
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(r.module.schemas.create, "input") } },
        },
        responses: {
          "201": json("Created", dataEnvelope(item)),
          "409": errorResponse("Conflicts with an existing record (unique constraint)"),
          ...commonErrors,
        },
      },
    },
    [`/api/${r.path}/{id}`]: {
      parameters: [idParameter],
      get: {
        tags: [r.tag],
        summary: `Get a ${r.noun}`,
        operationId: `get_${r.path}`,
        responses: {
          "200": json("Found", dataEnvelope(item)),
          "404": errorResponse("Not found"),
          ...commonErrors,
        },
      },
      patch: {
        tags: [r.tag],
        summary: `Update a ${r.noun}`,
        description: "Partial update: send only the fields to change (at least one).",
        operationId: `update_${r.path}`,
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(r.module.schemas.update, "input") } },
        },
        responses: {
          "200": json("Updated", dataEnvelope(item)),
          "404": errorResponse("Not found"),
          "409": errorResponse("Conflicts with an existing record (unique constraint)"),
          ...commonErrors,
        },
      },
      delete: {
        tags: [r.tag],
        summary: `Delete a ${r.noun}`,
        operationId: `delete_${r.path}`,
        responses: {
          "204": { description: "Deleted" },
          "404": errorResponse("Not found"),
          "409": errorResponse("Still referenced by other records"),
          ...commonErrors,
        },
      },
    },
  };
}

// ── Files & health (hand-written routes) ───────────────────────────────────

const fileDto = z.object({
  id: z.uuid(),
  name: z.string(),
  mimeType: z.string(),
  size: z.number().int(),
  createdAt: z.iso.datetime(),
});

const filePaths = {
  "/api/files": {
    get: {
      tags: ["Files"],
      summary: "List uploaded files",
      operationId: "list_files",
      parameters: queryParameters(pageQuery),
      responses: { "200": json("A page of files", pageEnvelope(ref("File"))), ...commonErrors },
    },
    post: {
      tags: ["Files"],
      summary: "Upload a file",
      description: "Stores the file in the bucket and records it. Size limit: `MAX_UPLOAD_SIZE_MB` (default 25 MB).",
      operationId: "upload_file",
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["file"],
              properties: { file: { type: "string", format: "binary" } },
            },
          },
        },
      },
      responses: {
        "201": json("Uploaded", dataEnvelope(ref("File"))),
        "413": errorResponse("File too large"),
        ...commonErrors,
      },
    },
  },
  "/api/files/{id}": {
    parameters: [idParameter],
    get: {
      tags: ["Files"],
      summary: "Get a file with a download link",
      description: "`downloadUrl` is a presigned bucket URL, valid for 5 minutes.",
      operationId: "get_file",
      responses: {
        "200": json(
          "Found",
          dataEnvelope({
            allOf: [
              ref("File"),
              {
                type: "object",
                required: ["downloadUrl"],
                properties: { downloadUrl: { type: "string", format: "uri" } },
              },
            ],
          }),
        ),
        "404": errorResponse("Not found"),
        ...commonErrors,
      },
    },
    delete: {
      tags: ["Files"],
      summary: "Delete a file",
      description: "Removes the database row and the object in the bucket.",
      operationId: "delete_file",
      responses: {
        "204": { description: "Deleted" },
        "404": errorResponse("Not found"),
        "409": errorResponse("Still referenced (e.g. by a document page)"),
        ...commonErrors,
      },
    },
  },
};

const healthPaths = {
  "/api/health": {
    get: {
      tags: ["Health"],
      summary: "Health check",
      description: "Used by Railway's healthcheck. Returns 503 when the database is unreachable.",
      operationId: "health",
      responses: {
        "200": json("Healthy", {
          type: "object",
          properties: { status: { const: "ok" }, db: { const: "up" } },
        }),
        "503": json("Database down", {
          type: "object",
          properties: { status: { const: "error" }, db: { const: "down" } },
        }),
      },
    },
  },
};

// ── Document ───────────────────────────────────────────────────────────────

const schemaNameFor = (r: CrudResource) => r.noun[0].toUpperCase() + r.noun.slice(1);

let cached: JsonSchema | undefined;

export function buildOpenApiSpec(): JsonSchema {
  if (cached) return cached;

  const schemas: Record<string, JsonSchema> = {
    ApiError: {
      type: "object",
      required: ["error"],
      properties: {
        error: {
          type: "object",
          required: ["code", "message"],
          properties: {
            code: {
              type: "string",
              enum: [
                "VALIDATION_ERROR",
                "UNAUTHORIZED",
                "FORBIDDEN",
                "NOT_FOUND",
                "CONFLICT",
                "PAYLOAD_TOO_LARGE",
                "TOO_MANY_REQUESTS",
                "SERVICE_UNAVAILABLE",
                "INTERNAL_ERROR",
              ],
            },
            message: { type: "string" },
            details: { description: "Field errors or constraint details, when available" },
          },
        },
      },
    },
    File: toJsonSchema(fileDto, "output"),
  };

  let paths: Record<string, unknown> = { ...healthPaths, ...clientPaths };
  for (const r of crudResources) {
    const name = schemaNameFor(r);
    schemas[name] = toJsonSchema(r.module.schemas.response, "output");
    paths = { ...paths, ...crudPaths(r, name) };
  }
  paths = { ...paths, ...filePaths };

  cached = {
    openapi: "3.1.0",
    info: {
      title: "Fiskalis API",
      version: "0.1.0",
      description:
        "Successful responses are wrapped in `{ data }`; errors are `{ error: { code, message, details? } }`.\n\n" +
        "**Clients** (web and mobile app) sign in with `/api/auth/otp` + `/api/auth/verify` and use `/api/me/*`. " +
        "The resource and file endpoints below are **admin only**.",
    },
    tags: [
      { name: "Health" },
      { name: "Auth", description: "Sign in with a code sent by e-mail. No passwords." },
      { name: "Me", description: "The signed-in client: onboarding, checklist, uploads, messages, account." },
      ...crudResources.map((r) => ({ name: r.tag, description: r.description })),
      { name: "Files", description: "Raw uploads stored in the S3-compatible bucket." },
    ],
    paths,
    components: { schemas, securitySchemes },
  };
  return cached;
}
