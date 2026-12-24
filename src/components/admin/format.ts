/** Dates and times for staff, always in Swiss time (the server runs in UTC). */
const TZ = "Europe/Zurich";

const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const time = (d: Date | string) => new Intl.DateTimeFormat("de-CH", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d));
export const date = (d: Date | string) => new Intl.DateTimeFormat("de-CH", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
export const shortDate = (d: Date | string) => new Intl.DateTimeFormat("de-CH", { timeZone: TZ, day: "2-digit", month: "2-digit" }).format(new Date(d));

/** "5 min ago", "2 h ago", "yesterday", "3 days ago", then 04.11.2026. */
export function ago(value: Date | string | null | undefined, now = new Date()): string {
  if (!value) return "—";
  const d = new Date(value);
  const mins = Math.round((now.getTime() - d.getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (day(d) === day(now) && mins < 12 * 60) return `${Math.round(mins / 60)} h ago`;
  if (day(d) === day(now)) return "today";
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (day(d) === day(yesterday)) return "yesterday";
  const days = Math.round((now.getTime() - d.getTime()) / 86_400_000);
  if (days < 7) return `${days} days ago`;
  return date(d);
}

/** "Today 11:08", "Yesterday 18:20", "04.11 14:02". */
export function when(value: Date | string, now = new Date()): string {
  const d = new Date(value);
  if (day(d) === day(now)) return `Today ${time(d)}`;
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return `Yesterday ${time(d)}`;
  return `${shortDate(d)} ${time(d)}`;
}

/** "today 10:44" for last sign-in. */
export function lastSeen(value: Date | string | null, now = new Date()): string {
  if (!value) return "never";
  const d = new Date(value);
  if (day(d) === day(now)) return `today ${time(d)}`;
  return ago(d, now);
}

export const chf = (v: string | null | undefined) => (v == null ? "—" : `${Number(v).toFixed(2)} CHF`);

export const greeting = (now = new Date()) => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(now));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export const longToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(now);

export const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  missing: "Missing",
  sent: "To review",
  validated: "Validated",
  redo: "Redo",
  not_needed: "Not needed",
  signed: "Signed",
  declined: "Declined",
  expired: "Expired",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
  disputed: "Disputed",
  charged_back: "Charged back",
  requested: "To decide",
  approved: "Approved",
  withdrawn: "Withdrawn",
  succeeded: "Refunded",
};

export const RELATION: Record<string, string> = { self: "Client", spouse: "Spouse", registered_partner: "Partner", child: "Child", other_dependent: "Dependent" };
