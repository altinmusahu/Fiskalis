/** Non-translated homepage values shared by every language. */
import { TARIFF } from "@/lib/pricing";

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

/** Pricing cards, in display order. Signed CHF amounts from the tariff (TTC). */
export const PLAN_AMOUNTS = {
  single: TARIFF.base.single,
  family: TARIFF.base.family,
  property: TARIFF.perProperty,
  avsAi: -TARIFF.avsAiDiscount,
} as const;
export type PlanId = keyof typeof PLAN_AMOUNTS;
/** Cards that add to / subtract from a base price show "+ " / "− ". */
export const PLAN_IS_ADJUSTMENT: Record<PlanId, boolean> = { single: false, family: false, property: true, avsAi: true };

/** Example code shown in the referral banner (a real one would come from the user). */
export const REFERRAL_EXAMPLE_CODE = "WELCOME20";
