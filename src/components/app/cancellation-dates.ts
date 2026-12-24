import type { Locale } from "@/i18n/config";
import { formatDate } from "@/i18n/format";
import type { CancellationOverview } from "@/server/modules/cancellations";

/** Formatted on the server, so the browser's time zone doesn't matter. */
export const cancellationDates = ({ request }: CancellationOverview, locale: Locale) => ({
  sent: request ? formatDate(request.createdAt, locale) : null,
  decided: request?.decidedAt ? formatDate(request.decidedAt, locale) : null,
});
