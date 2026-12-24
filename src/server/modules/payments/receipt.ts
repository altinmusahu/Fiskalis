import "server-only";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import { fmt, formatChf } from "@/i18n/format";
import type { AppDictionary } from "@/i18n/app";
import { COMPANY, COMPANY_VAT } from "@/lib/company";
import { fromCents, toCents } from "@/lib/money";
import type { PaymentItemSnapshot } from "@/server/db/schema";

export type ReceiptData = {
  number: string;
  paidAt: Date;
  clientName: string;
  taxYear: number;
  lines: PaymentItemSnapshot[];
  amountChf: string;
  method: "card" | "twint" | "invoice" | null;
  refunds: { amountChf: string; completedAt: Date | null }[];
};

const NAVY = rgb(0.094, 0.184, 0.369);
const MUTED = rgb(0.29, 0.345, 0.459);
const LEFT = 56;
const RIGHT = 539;

const day = (d: Date) => new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);

/** The PDF's built-in fonts only cover Western European letters: "ć" is printed as "c". */
const PLAIN: Record<string, string> = { "−": "–", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "ı": "i" };
export function printable(text: string, font: PDFFont): string {
  const encodable = (c: string) => {
    try {
      font.encodeText(c);
      return true;
    } catch {
      return false;
    }
  };
  return [...text.normalize("NFC").replace(/\s+/g, " ")]
    .map((c) => (encodable(c) ? c : [PLAIN[c] ?? "", c.normalize("NFD")[0], "?"].find((x) => x && encodable(x))!))
    .join("");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ").flatMap((w) => w.match(/.{1,40}/g) ?? [])) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

/** Receipt for a payment received, in the client's language. */
export async function receiptPdf(data: ReceiptData, t: AppDictionary["pay"]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const r = t.receipt;
  pdf.setTitle(`${r.title} ${data.number}`);
  pdf.setAuthor(COMPANY.name);

  let page = pdf.addPage([595, 842]);
  let y = 780;
  const need = (height: number) => {
    if (y - height < 56) {
      page = pdf.addPage([595, 842]);
      y = 780;
    }
  };
  const text = (value: string, opts: { x?: number; right?: boolean; font?: PDFFont; size?: number; muted?: boolean } = {}) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? 11;
    const s = printable(value, font);
    page.drawText(s, { x: opts.right ? RIGHT - font.widthOfTextAtSize(s, size) : (opts.x ?? LEFT), y, size, font, color: opts.muted ? MUTED : NAVY });
  };
  const rule = () => page.drawLine({ start: { x: LEFT, y: y + 6 }, end: { x: RIGHT, y: y + 6 }, thickness: 0.7, color: MUTED });
  const row = (label: string, amount: string, font = regular) => {
    const parts = wrap(printable(label, font), font, 11, 360);
    need(parts.length * 15 + 5);
    text(amount, { right: true, font });
    for (const part of parts) {
      text(part, { font });
      y -= 15;
    }
    y -= 5;
  };

  text("fiskalis", { font: bold, size: 22 });
  y -= 24;
  for (const l of [COMPANY.name, COMPANY.street, `${COMPANY.postalCode} ${COMPANY.town}`, COMPANY.uid, ...(COMPANY_VAT.number ? [`${r.vatNumber}: ${COMPANY_VAT.number}`] : [])]) {
    text(l, { size: 10, muted: true });
    y -= 14;
  }
  y -= 26;
  text(`${r.title} ${data.number}`, { font: bold, size: 18 });
  y -= 28;
  for (const [label, value] of [
    [r.date, day(data.paidAt)],
    [r.client, data.clientName],
    [r.taxYear, String(data.taxYear)],
    [r.method, data.method ? t.methods[data.method] : "–"],
  ]) {
    text(label, { muted: true });
    for (const part of wrap(printable(value, regular), regular, 11, 340)) {
      text(part, { x: 190 });
      y -= 17;
    }
  }
  y -= 20;
  rule();
  y -= 14;
  for (const l of data.lines) {
    row(`${l.label}${l.quantity > 1 ? ` × ${l.quantity}` : ""}`, formatChf(fromCents(l.quantity * toCents(l.unitPriceChf))));
  }
  need(60);
  rule();
  y -= 14;
  row(r.total, formatChf(data.amountChf), bold);
  if (COMPANY_VAT.number) {
    const vat = Math.round((toCents(data.amountChf) * COMPANY_VAT.ratePermille) / (1000 + COMPANY_VAT.ratePermille));
    row(fmt(r.vatIncluded, { rate: (COMPANY_VAT.ratePermille / 10).toFixed(1) }), formatChf(fromCents(vat)));
  }
  for (const x of data.refunds) row(fmt(r.refunded, { date: x.completedAt ? day(x.completedAt) : "" }), formatChf(`-${x.amountChf}`));
  y -= 16;
  need(20);
  text(r.thanks, { size: 10, muted: true });
  return pdf.save();
}
