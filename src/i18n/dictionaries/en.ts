import { COMPANY } from "@/lib/company";
import { publicPages } from "../public-pages";
import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Fiskalis — Tax expertise. Digital simplicity.",
    description:
      "Hand your tax return to a specialist: send your documents, talk to your advisor and sign online. About 15 minutes of your time.",
  },
  nav: {
    links: [
      { label: "How it works", section: "howItWorks" },
      { label: "Pricing", section: "pricing" },
      { label: "Referrals", section: "referral" },
      { label: "FAQ", section: "faq" },
    ],
    getApp: "Get the app",
    signIn: "Sign in",
    languageLabel: "Language",
  },
  hero: {
    badgeSeason: "2027 tax season",
    badge: "2026 tax return",
    titleLine1: "Simplify your taxes.",
    titleBefore: "Optimise your ",
    titleAccent: "deductions",
    titleAfter: ".",
    lead: [
      "Hand your tax return to a specialist and get personal support, right from your smartphone.",
      "Send your documents, talk to your advisor and sign your tax return online.",
    ],
    priceLine: "Single person: {price} incl. VAT. About 15 minutes of your time.",
    benefits: [
      "A personal tax advisor",
      "Optimised deductions",
      "Transparent prices",
      "No trips to an office",
    ],
    cta: "Start my tax return",
    trust: ["Encrypted documents", "ZertES electronic signature", "Swiss FADP compliant"],
    phone: {
      greeting: "Hello Léa,",
      title: "Just 2 more documents and you’re done.",
      remaining: "documents remaining",
      items: [
        { label: "Salary certificate", done: false, icon: "doc" },
        { label: "Health insurance premiums", done: true, icon: "doc" },
        { label: "Childcare costs", done: false, icon: "home" },
      ],
      cta: "Take a photo",
      chatName: "Perica",
      chat: "Your childcare costs are deductible. A photo of the invoice is all I need!",
      tag: "Signed in one tap.",
    },
  },
  steps: {
    title: "Four steps.",
    titleAccent: "Zero binders.",
    intro:
      "From sign-up to signature, everything happens in the app. Your advisor does the fiduciary’s work, you keep your evening.",
    items: [
      {
        title: "Sign up",
        text: "Language, canton, situation. You get an advisor right away — with their photo and first name.",
      },
      {
        title: "Photograph your papers",
        text: "A checklist made for you. Every photo is straightened, sorted and filed in your Fiskabox.",
      },
      {
        title: "Your advisor checks",
        text: "They check every deduction, write to you if anything is missing, and prepare your tax return.",
      },
      {
        title: "You sign. Done.",
        text: "Clear summary, tax estimate, electronic signature. The copy stays in your Fiskabox.",
      },
    ],
  },
  advisor: {
    tag: "a real first name",
    name: "Perica",
    role: "Your advisor · FR · DE",
    exampleLabel: "Example conversation",
    conversation: [
      { from: "client", text: "I changed jobs in June. Does that change anything?" },
      {
        from: "advisor",
        text: "Yes: I need both salary certificates. I’ve added them to your checklist.",
      },
    ],
    title: "Not a chatbot.",
    titleAccent: "A person.",
    text: "At Fiskalis, every client has a dedicated advisor. They see your whole file, check every deduction and answer your questions by message — in French or German.",
    points: [
      "Replies by message, attachments included",
      "Tells you exactly what’s missing",
      "Notifications when they reply",
    ],
  },
  fiskabox: {
    label: "Fiskabox",
    title: "The paper drawer that never overflows.",
    text: "A digital safe for the whole year. Photograph a document as soon as it arrives or forward a PDF by email: it’s filed by type and tax year, checked by your advisor and downloadable at any time.",
    tiles: [
      { title: "Income", text: "Salary certificates, AHV/IV pensions, daily allowances" },
      { title: "Deductions", text: "Pillar 3a, health insurance, childcare, donations" },
      { title: "Assets & debts", text: "Statements at 31.12, securities, mortgages" },
      { title: "Property", text: "Rent received, maintenance costs, condominium fees" },
    ],
  },
  noPassword: {
    label: "Sign-in",
    title: "No password.",
    titleAccent: "Just your e-mail.",
    text: "You file your taxes once a year, so a password is just one more thing to forget. Fiskalis sends a one-time code to your e-mail instead. The same account works in the app and on the web.",
    steps: [
      { title: "Enter your e-mail", text: "New or returning, it’s the same step. No sign-up form." },
      { title: "Type the 6-digit code", text: "It arrives by e-mail within seconds, is valid for 10 minutes and works only once." },
    ],
    whyTitle: "Why no password?",
    why: [
      "Nothing to remember from one tax year to the next",
      "No password that can be guessed, reused or leaked",
      "After 5 wrong codes, the address is locked for 15 minutes",
    ],
    mock: { codeTitle: "Check your e-mail", codeSent: "Code sent to anna@example.ch", unlock: "Unlock with Face ID", unlockHint: "or your fingerprint on Android" },
    web: "On a computer?",
    webLink: "Sign in on the web",
  },
  pillar: {
    badge: "In partnership with COLOS SA",
    title: "Open a pillar 3a. Your tax return is free ",
    titleAccent: "for up to 10 years.",
    text: "Book an appointment with a COLOS SA advisor right in the app — by video or at a branch. We only share your name, contact details and time slot, never your tax documents.",
    cta: "Free pillar 3a calculator",
    conditions: "Conditions apply — see the offer terms.",
    card: {
      label: "Your offer",
      rows: [
        { label: "2027 tax return", value: "free", positive: false },
        { label: "Years remaining", value: "9", positive: false },
        { label: "COLOS contract", value: "active", positive: true },
      ],
      caption: "Example of what you see in the app",
    },
  },
  pricing: {
    title: "Transparent prices.",
    titleAccent: "Accessible expertise.",
    subtitle: "Choose the option that fits your situation. Your price is announced before you commit to anything.",
    plans: [
      { id: "single", name: "Single person", featured: true },
      { id: "family", name: "Family", featured: false },
      { id: "property", name: "Property", unit: "per property", featured: false },
      { id: "avsAi", name: "Pensioners and IV recipients", unit: "discount", featured: false },
    ],
    vatNote: "All our prices include VAT, with no hidden fees.",
    avsAiNote:
      "Reduced rate for AHV and IV: pensioners and recipients of invalidity insurance (IV) benefits get a {discount} discount.",
  },
  referral: {
    title: "Refer friends.",
    titleAccent: "Save on your subscription.",
    text: "We email you a personal code. When someone signs up with it, we can offer you a lower Fiskalis software subscription price.",
    codeLabel: "Code",
  },
  faq: {
    title: publicPages.en.faq.title,
    items: publicPages.en.faq.sections.map(s => ({ q: s.title, a: s.text })),
  },
  footer: {
    title: "This year, we’ve got it covered.",
    tagline: "Tax expertise. Digital simplicity.",
    copyright: `© 2026 ${COMPANY.name} · fiskalis.ch`,
    links: [
      { label: "Terms & conditions", href: "terms" },
      { label: "Privacy", href: "privacy" },
      { label: "Cookies", href: "cookies" },
    ],
  },
  stores: {
    appStore: { top: "Download on the", name: "App Store" },
    googlePlay: { top: "GET IT ON", name: "Google Play" },
  },
  notFound: {
    title: "Page not found",
    text: "This page doesn’t exist or has moved.",
    back: "Back to the homepage",
  },
};
