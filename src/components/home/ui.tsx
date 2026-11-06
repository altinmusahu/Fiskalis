import type { ReactNode } from "react";

/** Shared building blocks for the homepage. */

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="h-8 w-7" />
      <span className="text-[1.35rem] font-bold tracking-tight text-navy">fiskalis</span>
    </span>
  );
}

/** Tilted orange receipt with a winking face. */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 32" className={className} aria-hidden="true">
      <g transform="rotate(-8 14 16)">
        <path
          d="M4 3.5Q4 2 5.5 2h17Q24 2 24 3.5V28l-2.5-1.6L19 28l-2.5-1.6L14 28l-2.5-1.6L9 28l-2.5-1.6L4 28Z"
          fill="var(--color-orange)"
        />
        <circle cx="10" cy="12" r="1.7" fill="var(--color-navy)" />
        <path d="M16.2 12.4q1.8-2.4 3.6 0" stroke="var(--color-navy)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M9 17.5q5 4.2 10 0" stroke="var(--color-navy)" strokeWidth="1.9" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Italic serif accent used inside headings. */
export function Accent({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <em className={`font-serif font-normal italic ${className}`}>{children}</em>;
}

/** Saw-tooth edge. `color` is the colour of the teeth. */
export function Zigzag({ color, direction }: { color: string; direction: "up" | "down" }) {
  return (
    <div
      aria-hidden="true"
      className={`zigzag ${direction === "up" ? "zigzag-up" : "zigzag-down"}`}
      style={{ ["--zz" as string]: color }}
    />
  );
}

/** Small tilted label, e.g. "Signé en 1 geste." */
export function Tag({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-block bg-orange px-3 py-1.5 font-serif text-[0.95rem] italic text-navy shadow-md ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Advisor avatar. Pass `src` once a real photo exists (e.g. /advisors/perica.png);
 * until then it shows the initial on the brand gradient.
 */
export function Avatar({ name, src, size = 40 }: { name: string; src?: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-yellow to-orange font-semibold text-navy"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{name[0]}</span>
      )}
    </span>
  );
}

// ── Icons (stroke, 24px grid) ───────────────────────────────────────────────

type IconProps = { className?: string };
const icon = (path: ReactNode) =>
  function Icon({ className = "h-4 w-4" }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        {path}
      </svg>
    );
  };

export const LockIcon = icon(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>,
);
export const PenIcon = icon(<path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" />);
export const ShieldIcon = icon(<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />);
export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const ArrowRightIcon = icon(<path d="M5 12h14M13 6l6 6-6 6" />);
export const FolderIcon = icon(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />);
export const PhoneIcon = icon(
  <>
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18h2" />
  </>,
);
export const HomeIcon = icon(<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" />);
export const DocIcon = icon(
  <>
    <path d="M7 3h7l5 5v13H7z" />
    <path d="M14 3v5h5" />
  </>,
);
