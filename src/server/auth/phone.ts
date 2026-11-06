/**
 * Swiss mobile numbers. The UI shows a fixed "+41" and the user types the
 * rest, with or without spaces or a leading 0 (e.g. "079 123 45 67" or
 * "79 123 45 67"). Stored as E.164: "+41791234567".
 */
export function normalizeSwissMobile(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+41")) digits = digits.slice(3);
  else if (digits.startsWith("0041")) digits = digits.slice(4);
  digits = digits.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = digits.slice(1);
  // Swiss mobile prefixes: 075–079
  return /^7[5-9]\d{7}$/.test(digits) ? `+41${digits}` : null;
}

/** "+41791234567" → "+41 79 123 45 67" */
export function formatSwissPhone(e164: string): string {
  const m = e164.match(/^\+41(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return m ? `+41 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}
