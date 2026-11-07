import type { Language } from "@/server/db/schema";

type LabelRow = { labelFr: string; labelEn: string; labelDe: string | null; labelIt: string | null };

/** Document type label in the user's language (DE/IT fall back to EN), with {firstName} filled in. */
export function documentLabel(row: LabelRow, language: Language, firstName?: string | null): string {
  const raw =
    language === "fr"
      ? row.labelFr
      : language === "de"
        ? (row.labelDe ?? row.labelEn)
        : language === "it"
          ? (row.labelIt ?? row.labelEn)
          : row.labelEn;
  return raw.replaceAll("{firstName}", firstName ?? "");
}

/** Fiskalis starts with the 2027 tax year; no dossiers exist before it. */
export const FIRST_TAX_YEAR = 2027;

/** The tax year shown by default: the current calendar year, never before 2027. */
export const currentTaxYear = (now = new Date()) => Math.max(now.getFullYear(), FIRST_TAX_YEAR);

/**
 * Years a client can open a dossier for, newest first: from 2027 up to next
 * calendar year (only 2027 until then; 2028 and 2027 during 2027, …).
 */
export function selectableTaxYears(now = new Date()): number[] {
  const last = Math.max(now.getFullYear() + 1, FIRST_TAX_YEAR);
  return Array.from({ length: last - FIRST_TAX_YEAR + 1 }, (_, i) => last - i);
}

/** A valid selectable year from a cookie/header/body value, or null. */
export function parseTaxYear(value: unknown, now = new Date()): number | null {
  const n = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return selectableTaxYears(now).includes(n) ? n : null;
}

/** Cookie (web) and header (mobile app) that carry the selected tax year. */
export const TAX_YEAR_COOKIE = "fiskalis_tax_year";
export const TAX_YEAR_HEADER = "x-fiskalis-year";

/**
 * Versions of the legal texts the client accepts. Placeholders until the
 * final terms and privacy policy are published — bump on every change.
 */
export const LEGAL_VERSIONS = { terms: "draft-2026-11", privacy: "draft-2026-11" } as const;
