/**
 * "How it works" page. Text shown *inside* the phone mockups mostly comes
 * from the app dictionaries (src/i18n/app), so the illustrations always match
 * the real app; only page copy and a few screen-only strings live here.
 */
export const howEn = {
  meta: {
    title: "How it works · Fiskalis",
    description: "From sign-up to signature: see every screen of Fiskalis, step by step. About 15 minutes of your time, on your phone or your computer.",
  },
  hero: {
    eyebrow: "How it works",
    title: "From sign-up to signature in",
    titleAccent: "four small steps.",
    lead: "Answer a few simple questions on your phone or your computer, photograph your documents, and your advisor does the rest. Here is exactly what you’ll see.",
    web: "Prefer the computer?",
    webLink: "Start on fiskalis.ch",
  },
  stepLabel: "Step {n} of 4",
  steps: {
    welcome: {
      kicker: "Before you start",
      title: "Meet your advisor",
      text: "Open the app, or fiskalis.ch on your computer. A real person greets you — your advisor for the whole year. No forms yet.",
      points: ["Choose French, German, English or Italian at any time", "Same account on your phone and your computer"],
    },
    signIn: {
      kicker: "Sign in",
      title: "No password. Just a code.",
      text: "Type your e-mail address and we send you a 6-digit code. New or returning — it’s the same step.",
      points: ["The code is valid for 10 minutes", "After several wrong tries, sign-in pauses for a few minutes", "Your terms and privacy choices come later"],
    },
    dossier: {
      title: "Your dossier",
      text: "Where you lived on 31 December, and whether we already know you. New clients also send last year’s tax return.",
      points: ["All 26 cantons", "Moved during the year? Your advisor asks for the previous address"],
    },
    household: {
      title: "Your household",
      text: "Your civil status on 31 December and the people who count for your taxes: your spouse, and your children with their school and custody.",
      points: ["Married couples file one return together", "Add every child or dependant"],
    },
    situations: {
      title: "Your year",
      text: "Work, how you get there, your home and money matters — one tab per person. Every answer updates your personal checklist live.",
      points: ["Big buttons, no tax jargon", "The checklist only asks for what applies to you"],
    },
    paperwork: {
      title: "The only paperwork",
      text: "Accept the terms and the privacy policy, choose reminders, and sign the mandate so your advisor can deal with the tax office. Each adult signs once.",
      points: ["Electronic signature (ZertES)", "Your documents are encrypted; only your advisor sees them"],
    },
  },
  after: {
    title: "Then your advisor",
    titleAccent: "takes over.",
    text: "Your checklist is ready. Photograph each document — or upload it from your computer — and your advisor checks everything.",
  },
  cta: {
    title: "Ready when you are.",
    text: "Get the app, or start right now on your computer. It’s the same account.",
    web: "Start on the computer",
  },
  screens: {
    welcomeBubble: "Hi! I’m Perica, your tax advisor.",
    tapMe: "tap me",
    welcomeTitle: "Your taxes, done by a real person.",
    welcomeSub: "From your sofa, in about 15 minutes.",
    getStarted: "Get started",
    haveAccount: "I already have an account",
    cardSalary: "Salary certificate",
    cardPillar: "Pillar 3a",
    signInBubble: "No password to remember — I’ll just e-mail you a code.",
    signInNote: "By continuing you accept that we send you a one-time code. Your terms and privacy choices come later.",
    codeChange: "Change",
    codeFoot: "After several wrong tries, sign-in pauses for a few minutes to keep your account safe.",
    householdTitle: "Who’s in your household?",
    people: "People",
    born: "born {date}",
    edit: "Edit",
    situationsTitle: "Tell us about {year}",
    homeMoney: "Home & money",
    paperworkTitle: "Last step: the paperwork",
    paperworkSub: "The only paperwork you’ll do with us.",
    privacyHint: "Your documents are encrypted and only your advisor sees them.",
    remindersHint: "Optional. You can switch this off any time in Account.",
    mandate: "Mandate for Fiskalis",
    mandateText: "Lets your advisor deal with the tax office for you. Each adult in the dossier signs once.",
    signNow: "Sign now",
    sendLink: "Send a link",
    blocked: "Accept the terms and sign to continue",
  },
};

type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? Widen<U>[] : { [K in keyof T]: Widen<T[K]> };
export type HowDictionary = Widen<typeof howEn>;
