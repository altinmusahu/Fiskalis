import type { DossierFilters } from "./admin.repository";

const STATUSES = ["draft", "submitted", "in_progress", "completed", "cancelled"] as const;

/** Dossier list filters from URL search params (unknown values are ignored). */
export function dossierFiltersFrom(p: Record<string, string | string[] | undefined>): DossierFilters {
  const one = (k: string) => {
    const v = p[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const year = Number(one("year"));
  const status = one("status");
  const type = one("type");
  const advisor = one("advisor");
  const canton = one("canton")?.toUpperCase();
  return {
    q: one("q")?.slice(0, 100),
    year: Number.isInteger(year) && year > 2000 && year < 2100 ? year : undefined,
    canton: canton && /^[A-Z]{2}$/.test(canton) ? canton : undefined,
    advisor: advisor === "none" || (advisor && /^[0-9a-f-]{36}$/i.test(advisor)) ? advisor : undefined,
    clientType: type === "new" || type === "returning" ? type : undefined,
    status: STATUSES.find((s) => s === status),
  };
}
