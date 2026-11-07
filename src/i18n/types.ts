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
    badgeYear: string;
    badge: string;
    titleBefore: string;
    titleAccent: string;
    titleAfter: string;
    lead: { before: string; strong: string; after: string };
    /** Line under the store badges. */
    available: string;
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
    steps: [Step, Step, Step];
    whyTitle: string;
    why: [string, string, string];
    /** Texts inside the illustration. */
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
    plans: { id: PlanId; name: string; text: string; featured: boolean }[];
    currency: string;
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
