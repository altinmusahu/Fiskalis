/** Non-translated homepage values shared by every language. */

export const LINKS = {
  /** Store listings: replace with the real URLs once the apps are published. */
  appStore: "#",
  googlePlay: "#",
  pillarCalculator: "#",
  pillarConditions: "#",
  terms: "#",
  privacy: "#",
  cookies: "#",
} as const;

/** Section anchors (same in every language so links can be shared). */
export const SECTIONS = {
  howItWorks: "how-it-works",
  pricing: "pricing",
  pillar: "pillar-3a",
  referral: "referral",
  faq: "faq",
  download: "download",
} as const;
export type SectionKey = keyof typeof SECTIONS;

/** Prices in CHF, shown on the pricing cards. */
export const PLAN_PRICES = {
  simple: "29.99",
  couple: "49.99",
  owner: "69.99",
  selfEmployed: "59.99",
} as const;
export type PlanId = keyof typeof PLAN_PRICES;

/** Example code shown in the referral banner (a real one would come from the user). */
export const REFERRAL_EXAMPLE_CODE = "WELCOME20";
