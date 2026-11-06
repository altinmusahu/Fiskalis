"use client";

import { useState } from "react";
import { TextInput } from "./ui";

/** "1983-02-07" → "07.02.1983" */
export const isoToSwiss = (iso: string | null | undefined) =>
  iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "";

/** "07.02.1983" → "1983-02-07", or null if incomplete/invalid. */
export function swissToIso(v: string): string | null {
  const m = v.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const day = Number(d), month = Number(mo), year = Number(y);
  if (year < 1900 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCDate() === day ? `${y}-${mo}-${d}` : null;
}

/**
 * Date typed with digits only; the dots are added automatically (brief §1:
 * "la date se tape en chiffres seuls"). Calls onChange with ISO or null.
 */
export function DateInput({
  id,
  value,
  onChange,
  placeholder,
}: {
  id?: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  placeholder: string;
}) {
  const [text, setText] = useState(isoToSwiss(value));
  return (
    <TextInput
      id={id}
      inputMode="numeric"
      autoComplete="bday"
      placeholder={placeholder}
      value={text}
      maxLength={10}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
        const formatted = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join(".");
        setText(formatted);
        onChange(swissToIso(formatted));
      }}
    />
  );
}
