import type { Dictionary } from "@/i18n/types";
import { LINKS } from "./links";

/**
 * App Store and Google Play download buttons.
 *
 * These are drawn in code so they follow the page language. Before launch,
 * Apple and Google require their official badge artwork: download the
 * localized badges from Apple's and Google's marketing guidelines pages, put
 * them in /public/badges/ and swap the contents of these links.
 */
export function StoreBadges({
  t,
  size = "md",
  className = "",
  id,
}: {
  t: Dictionary["stores"];
  size?: "md" | "lg";
  className?: string;
  /** Anchor id, e.g. for the header's "Get the app" link. */
  id?: string;
}) {
  const height = size === "lg" ? "h-[3.6rem]" : "h-[3.25rem]";
  const badge = `inline-flex ${height} items-center gap-3 rounded-xl bg-black pl-3.5 pr-5 text-white ring-1 ring-white/25 transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange`;

  return (
    <div id={id} className={`flex flex-wrap gap-3 ${className}`}>
      <a
        href={LINKS.appStore}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t.appStore.top} ${t.appStore.name}`.replace("’ ", "’")}
        className={badge}
      >
        <AppleLogo className="h-7 w-7 shrink-0" />
        <span className="flex flex-col leading-none">
          <span className="text-[0.65rem] font-medium">{t.appStore.top}</span>
          <span className="mt-1 text-[1.3rem] font-semibold tracking-tight">{t.appStore.name}</span>
        </span>
      </a>
      <a
        href={LINKS.googlePlay}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t.googlePlay.top} ${t.googlePlay.name}`}
        className={badge}
      >
        <GooglePlayLogo className="h-7 w-7 shrink-0" />
        <span className="flex flex-col leading-none">
          <span className="text-[0.62rem] font-medium uppercase tracking-wide">{t.googlePlay.top}</span>
          <span className="mt-1 text-[1.3rem] font-semibold tracking-tight">{t.googlePlay.name}</span>
        </span>
      </a>
    </div>
  );
}

function AppleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

function GooglePlayLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M3.6 1.8 13.4 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1Z" fill="#4285F4" />
      <path d="M3.6 1.8 16.6 9.2 13.4 12Z" fill="#34A853" />
      <path d="M3.6 22.2 13.4 12l3.2 2.8Z" fill="#EA4335" />
      <path d="m16.6 9.2 3.8 2.1c.6.3.6 1.1 0 1.4l-3.8 2.1-3.2-2.8Z" fill="#FBBC04" />
    </svg>
  );
}
