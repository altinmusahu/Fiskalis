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

/** The year clients file for: the previous calendar year (2025 during 2026). */
export const currentTaxYear = (now = new Date()) => now.getFullYear() - 1;

/**
 * Versions of the legal texts the client accepts. Placeholders until the
 * final terms and privacy policy are published — bump on every change.
 */
export const LEGAL_VERSIONS = { terms: "draft-2026-11", privacy: "draft-2026-11" } as const;
