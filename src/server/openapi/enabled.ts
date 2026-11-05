import "server-only";

/**
 * API docs are on by default in development and off in production, because
 * the API has no authentication yet. Set API_DOCS_ENABLED=true|false to override.
 */
export function apiDocsEnabled(): boolean {
  const flag = process.env.API_DOCS_ENABLED;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export const docsDisabledResponse = () =>
  Response.json(
    { error: { code: "NOT_FOUND", message: "API docs are disabled (set API_DOCS_ENABLED=true)" } },
    { status: 404 },
  );
