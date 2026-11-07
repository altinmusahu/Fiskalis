import { AppError, ConflictError, ValidationError } from "./errors";

type PgError = { code: string; constraint?: string; detail?: string; column?: string };

export function findPgError(err: unknown): PgError | undefined {
  // Drizzle wraps driver errors (DrizzleQueryError) and keeps the pg error in `cause`.
  for (let e = err, depth = 0; e && depth < 5; e = (e as { cause?: unknown }).cause, depth++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return e as PgError;
  }
  return undefined;
}

/**
 * Turns Postgres constraint violations into client errors, so the database
 * stays the source of truth for integrity rules. Returns undefined for
 * anything that is a real server error.
 */
export function mapDatabaseError(err: unknown): AppError | undefined {
  const pg = findPgError(err);
  if (!pg) return undefined;
  const details = { constraint: pg.constraint, column: pg.column };

  switch (pg.code) {
    case "23505": // unique_violation
      return new ConflictError(`Already exists (${pg.constraint ?? "unique constraint"})`);
    case "23503": // foreign_key_violation
      return pg.detail?.includes("is still referenced")
        ? new ConflictError("Cannot delete: other records still reference it")
        : new ValidationError("Referenced record does not exist", details);
    case "23514": // check_violation
      return new ValidationError(`Constraint failed: ${pg.constraint ?? "check"}`, details);
    case "23502": // not_null_violation
      return new ValidationError(`Missing required field: ${pg.column ?? "unknown"}`, details);
    case "22P02": // invalid_text_representation
    case "22003": // numeric_value_out_of_range
    case "22007": // invalid_datetime_format
    case "22008": // datetime_field_overflow
      return new ValidationError("Invalid value", details);
    default:
      return undefined;
  }
}
