import type { PlanId, SectionKey } from "@/components/home/links";

/**
 * Shape every language file must have. A missing or extra key in any
 * dictionary is a compile error. Values in [BRACKETS] are placeholders.
 */
export type Dictionary = {
  meta: { title: string; description: string };
  nav: {
    links: { label: string; section: SectionKey }[];
    /** Header button that scrolls to the download badges. */
    getApp: string;
    /** Link to the web app's sign-in page. */
    signIn: string;
    languageLabel: string;
  };
  hero: {
    /** Season label, e.g. "Saison fiscale 2027" (pill) + "Déclaration 2026". */
    badgeSeason: string;
    badge: string;
    /** First line, then a second line with an underlined accent word. */
    titleLine1: string;
    titleBefore: string;
    titleAccent: string;
    titleAfter: string;
    /** Paragraphs under the title. */
    lead: [string, string];
    /** Bold line; {price} is the single-person price from src/lib/pricing.ts. */
    priceLine: string;
    benefits: [string, string, string, string];
    /** Main call to action (opens the web app's sign-in / onboarding). */
    cta: string;
    trust: [string, string, string];
    phone: {
      greeting: string;
      title: string;
      remaining: string;
      items: { label: string; done: boolean; icon: "doc" | "home" }[];
      cta: string;
      chatName: string;
      chat: string;
      tag: string;
    };
  };
  steps: {
    title: string;
    titleAccent: string;
    intro: string;
    items: { title: string; text: string }[];
  };
  advisor: {
    tag: string;
    name: string;
    role: string;
    exampleLabel: string;
    conversation: { from: "client" | "advisor"; text: string }[];
    title: string;
    titleAccent: string;
    text: string;
    points: string[];
  };
  fiskabox: {
    label: string;
    title: string;
    text: string;
    tiles: { title: string; text: string }[];
  };
  /** "No password" section: e-mail code sign-in, Face ID / fingerprint in the app. */
  noPassword: {
    label: string;
    title: string;
    titleAccent: string;
    text: string;
    steps: [Step, Step];
    whyTitle: string;
    why: [string, string, string];
    mock: { codeTitle: string; codeSent: string; unlock: string; unlockHint: string };
    web: string;
    webLink: string;
  };
  pillar: {
    badge: string;
    title: string;
    titleAccent: string;
    text: string;
    cta: string;
    conditions: string;
    card: {
      label: string;
      rows: { label: string; value: string; positive: boolean }[];
      caption: string;
    };
  };
  pricing: {
    title: string;
    titleAccent: string;
    subtitle: string;
    /** Amounts come from src/lib/pricing.ts; `unit` is shown after the amount. */
    plans: { id: PlanId; name: string; unit?: string; featured: boolean }[];
    /** Bold line under the cards. */
    vatNote: string;
    /** {discount} is the AVS/AI discount amount. */
    avsAiNote: string;
  };
  referral: {
    title: string;
    titleAccent: string;
    text: string;
    codeLabel: string;
  };
  faq: {
    title: string;
    items: { q: string; a: string }[];
  };
  footer: {
    title: string;
    tagline: string;
    copyright: string;
    links: { label: string; href: "terms" | "privacy" | "cookies" }[];
  };
  /** Store badge texts, using each store's official localized wording. */
  stores: {
    appStore: { top: string; name: string };
    googlePlay: { top: string; name: string };
  };
  notFound: { title: string; text: string; back: string };
};

type Step = { title: string; text: string };
