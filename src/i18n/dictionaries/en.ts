import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Fiskalis — Your taxes, done by a human",
    description:
      "Send your documents as photos and your advisor prepares your tax return. About 15 minutes of your time, no printing, no trips to an office.",
  },
  nav: {
    links: [
      { label: "How it works", section: "howItWorks" },
      { label: "Pricing", section: "pricing" },
      { label: "Pillar 3a", section: "pillar" },
      { label: "Referrals", section: "referral" },
    ],
    getApp: "Get the app",
    signIn: "Sign in",
    languageLabel: "Language",
  },
  hero: {
    badgeYear: "2027",
    badge: "2027 tax returns now open · FR · DE",
    titleBefore: "Your taxes, done by ",
    titleAccent: "a human",
    titleAfter: ". From your sofa.",
    lead: {
      before:
        "Send your documents as photos. Your advisor checks every deduction and answers you by message. You sign in the app. About ",
      strong: "15 minutes",
      after: " of your time — no printing, no trips to an office.",
    },
    available: "Available on iPhone and Android",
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
      { title: "Then just Face ID or your fingerprint", text: "In the iPhone and Android app you stay signed in, and the app opens with Face ID or your fingerprint." },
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
    title: "A clear price,",
    titleAccent: "announced upfront.",
    subtitle: "Pay online by card or TWINT. Your referral credit is deducted automatically.",
    plans: [
      { id: "simple", name: "Simple", text: "Employed, a single source of income", featured: false },
      { id: "couple", name: "Couple", text: "Married or partners, with or without children", featured: false },
      { id: "owner", name: "Homeowner", text: "Mortgage, imputed rental value, maintenance costs", featured: true },
      { id: "selfEmployed", name: "Self-employed", text: "Self-employed business activity", featured: false },
    ],
    currency: "CHF",
  },
  referral: {
    title: "CHF 20 per friend.",
    titleAccent: "For real.",
    text: "Share your code. When your friend’s tax return is done and paid, CHF 20 lands in your credit — deducted from your next invoice.",
    codeLabel: "Your code",
  },
  faq: {
    title: "Frequently asked questions",
    items: [
      {
        q: "Are my documents safe?",
        a: "They’re encrypted in transit and at rest, and only your advisor can access them. Every access is recorded in a tamper-proof log. We comply with the Swiss data protection law (FADP).",
      },
      { q: "Why is there no password?", a: "You only need Fiskalis a few times a year, and passwords are easy to forget and can leak. Instead, we e-mail you a 6-digit code that is valid for 10 minutes and works only once. In the app you stay signed in and simply open it with Face ID or your fingerprint." },
      { q: "Do I really not have to print anything?", a: "[ANSWER TO BE WRITTEN]" },
      { q: "Which cantons do you cover?", a: "[ANSWER TO BE WRITTEN — cantons covered at launch]" },
      { q: "How does the COLOS “up to 10 years” offer work?", a: "[ANSWER TO BE WRITTEN — offer terms]" },
    ],
  },
  footer: {
    title: "This year, we’ve got it covered.",
    tagline: "The fiduciary with a human face",
    copyright: "© 2026 Fiskalis · fiskalis.ch",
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
