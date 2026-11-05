import { connection } from "next/server";
import { apiDocsEnabled, docsDisabledResponse } from "@/server/openapi/enabled";
import { buildOpenApiSpec } from "@/server/openapi/spec";

/** GET /api/openapi.json — the OpenAPI 3.1 document. */
export async function GET() {
  await connection(); // evaluate the on/off flag per request, not at build time
  if (!apiDocsEnabled()) return docsDisabledResponse();
  return Response.json(buildOpenApiSpec());
}
