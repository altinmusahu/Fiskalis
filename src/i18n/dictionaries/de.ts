import { COMPANY } from "@/lib/company";
import { publicPages } from "../public-pages";
import type { Dictionary } from "../types";

// Swiss Standard German: "ss" instead of "ß", formal "Sie".
export const de: Dictionary = {
  meta: {
    title: "Fiskalis — Steuerkompetenz. Digitale Einfachheit.",
    description:
      "Vertrauen Sie Ihre Steuererklärung einer Fachperson an: Unterlagen übermitteln, mit Ihrem Berater austauschen und online unterschreiben. Rund 15 Minuten Ihrer Zeit.",
  },
  nav: {
    links: [
      { label: "So funktioniert’s", section: "howItWorks" },
      { label: "Preise", section: "pricing" },
      { label: "Weiterempfehlen", section: "referral" },
      { label: "FAQ", section: "faq" },
    ],
    getApp: "App laden",
    signIn: "Anmelden",
    languageLabel: "Sprache",
  },
  hero: {
    badgeSeason: "Steuersaison 2027",
    badge: "Steuererklärung 2026",
    titleLine1: "Vereinfachen Sie Ihre Steuern.",
    titleBefore: "Optimieren Sie Ihre ",
    titleAccent: "Abzüge",
    titleAfter: ".",
    lead: [
      "Vertrauen Sie Ihre Steuererklärung einer Fachperson an und profitieren Sie von einer persönlichen Begleitung – direkt auf Ihrem Smartphone.",
      "Übermitteln Sie Ihre Unterlagen, tauschen Sie sich mit Ihrem Berater aus und unterschreiben Sie Ihre Steuererklärung online.",
    ],
    priceLine: "Einzelperson: {price} inkl. MWST. Rund 15 Minuten Ihrer Zeit.",
    benefits: [
      "Ein persönlicher Steuerberater",
      "Optimierte Abzüge",
      "Transparente Preise",
      "Kein Termin vor Ort nötig",
    ],
    cta: "Meine Steuererklärung starten",
    trust: ["Verschlüsselte Dokumente", "Elektronische Signatur nach ZertES", "nDSG-konform"],
    phone: {
      greeting: "Hallo Léa,",
      title: "Nur noch 2 Dokumente, dann ist alles da.",
      remaining: "Dokumente fehlen noch",
      items: [
        { label: "Lohnausweis", done: false, icon: "doc" },
        { label: "Krankenkassenprämien", done: true, icon: "doc" },
        { label: "Kinderbetreuungskosten", done: false, icon: "home" },
      ],
      cta: "Foto aufnehmen",
      chatName: "Perica",
      chat: "Ihre Kinderbetreuungskosten sind abzugsfähig. Ein Foto der Rechnung genügt!",
      tag: "Mit einem Tipp unterschrieben.",
    },
  },
  steps: {
    title: "Vier Schritte.",
    titleAccent: "Null Ordner.",
    intro:
      "Von der Anmeldung bis zur Unterschrift läuft alles in der App. Ihr Berater übernimmt die Arbeit des Treuhänders, Sie behalten Ihren Feierabend.",
    items: [
      {
        title: "Registrieren Sie sich",
        text: "Sprache, Kanton, Situation. Sie erhalten sofort einen persönlichen Berater — mit Foto und Vornamen.",
      },
      {
        title: "Fotografieren Sie Ihre Unterlagen",
        text: "Eine Checkliste nur für Sie. Jedes Foto wird begradigt, sortiert und in Ihrer Fiskabox abgelegt.",
      },
      {
        title: "Ihr Berater prüft",
        text: "Er kontrolliert jeden Abzug, meldet sich, wenn etwas fehlt, und bereitet Ihre Steuererklärung vor.",
      },
      {
        title: "Sie unterschreiben. Fertig.",
        text: "Klare Zusammenfassung, Steuerschätzung, elektronische Signatur. Die Kopie bleibt in Ihrer Fiskabox.",
      },
    ],
  },
  advisor: {
    tag: "ein echter Vorname",
    name: "Perica",
    role: "Ihr Berater · FR · DE",
    exampleLabel: "Beispiel einer Unterhaltung",
    conversation: [
      { from: "client", text: "Ich habe im Juni die Stelle gewechselt. Ändert das etwas?" },
      {
        from: "advisor",
        text: "Ja: Ich brauche beide Lohnausweise. Ich habe sie Ihrer Checkliste hinzugefügt.",
      },
    ],
    title: "Kein Chatbot.",
    titleAccent: "Ein Mensch.",
    text: "Bei Fiskalis hat jeder Kunde einen persönlichen Berater. Er sieht Ihr ganzes Dossier, prüft jeden Abzug und beantwortet Ihre Fragen per Nachricht — auf Französisch oder Deutsch.",
    points: [
      "Er antwortet per Nachricht, auch mit Anhängen",
      "Er sagt Ihnen genau, was fehlt",
      "Benachrichtigung, sobald er antwortet",
    ],
  },
  fiskabox: {
    label: "Fiskabox",
    title: "Die Papierschublade, die nie überquillt.",
    text: "Ein digitaler Tresor für das ganze Jahr. Fotografieren Sie ein Dokument, sobald es eintrifft, oder leiten Sie ein PDF per E-Mail weiter: Es wird nach Art und Steuerjahr abgelegt, von Ihrem Berater geprüft und ist jederzeit herunterladbar.",
    tiles: [
      { title: "Einkommen", text: "Lohnausweise, AHV/IV-Renten, Taggelder" },
      { title: "Abzüge", text: "Säule 3a, Krankenkasse, Kinderbetreuung, Spenden" },
      { title: "Vermögen & Schulden", text: "Kontoauszüge per 31.12., Wertschriften, Hypotheken" },
      { title: "Liegenschaften", text: "Mieteinnahmen, Unterhaltskosten, Stockwerkeigentum" },
    ],
  },
  noPassword: {
    label: "Anmeldung",
    title: "Kein Passwort.",
    titleAccent: "Nur Ihre E-Mail.",
    text: "Die Steuererklärung machen Sie einmal im Jahr – ein Passwort ist da nur etwas mehr zum Vergessen. Fiskalis schickt Ihnen stattdessen einen Einmalcode per E-Mail. Dasselbe Konto funktioniert in der App und im Web.",
    steps: [
      { title: "E-Mail eingeben", text: "Neu oder bereits Kunde – es ist derselbe Schritt. Kein Registrierungsformular." },
      { title: "6-stelligen Code eintippen", text: "Er kommt in Sekunden per E-Mail, gilt 10 Minuten und funktioniert nur einmal." },
    ],
    whyTitle: "Warum kein Passwort?",
    why: [
      "Nichts, das Sie sich von Steuerjahr zu Steuerjahr merken müssen",
      "Kein Passwort, das erraten, wiederverwendet oder gestohlen werden kann",
      "Nach 5 falschen Codes wird die Adresse 15 Minuten gesperrt",
    ],
    mock: { codeTitle: "Prüfen Sie Ihre E-Mails", codeSent: "Code gesendet an anna@example.ch", unlock: "Mit Face ID entsperren", unlockHint: "oder mit Fingerabdruck auf Android" },
    web: "Am Computer?",
    webLink: "Im Web anmelden",
  },
  pillar: {
    badge: "In Partnerschaft mit COLOS SA",
    title: "Eröffnen Sie eine Säule 3a. Ihre Steuererklärung ist gratis — ",
    titleAccent: "bis zu 10 Jahre lang.",
    text: "Buchen Sie direkt in der App einen Termin bei COLOS SA — per Video oder in der Filiale. Wir übermitteln nur Ihren Namen, Ihre Kontaktdaten und Ihren Termin, niemals Ihre Steuerunterlagen.",
    cta: "Gratis Säule-3a-Rechner",
    conditions: "Unter Bedingungen — siehe Angebotsbedingungen.",
    card: {
      label: "Ihr Angebot",
      rows: [
        { label: "Steuererklärung 2027", value: "gratis", positive: false },
        { label: "Verbleibende Jahre", value: "9", positive: false },
        { label: "COLOS-Vertrag", value: "aktiv", positive: true },
      ],
      caption: "Beispielanzeige in der App",
    },
  },
  pricing: {
    title: "Transparente Preise.",
    titleAccent: "Zugängliche Expertise.",
    subtitle: "Wählen Sie das passende Angebot für Ihre Situation. Ihr Preis steht fest, bevor Sie sich verpflichten.",
    plans: [
      { id: "single", name: "Einzelperson", featured: true },
      { id: "family", name: "Familie", featured: false },
      { id: "property", name: "Liegenschaft", unit: "pro Liegenschaft", featured: false },
      { id: "avsAi", name: "Pensionierte und IV-Beziehende", unit: "Rabatt", featured: false },
    ],
    vatNote: "Alle Preise inkl. MWST, ohne versteckte Kosten.",
    avsAiNote:
      "Vorzugstarif AHV und IV: Pensionierte sowie Bezügerinnen und Bezüger einer Rente der Invalidenversicherung erhalten einen Rabatt von {discount}.",
  },
  referral: {
    title: "Weiterempfehlen.",
    titleAccent: "Beim Abonnement sparen.",
    text: "Wir senden Ihnen einen persönlichen Code per E-Mail. Registriert sich jemand damit, können wir Ihnen einen günstigeren Fiskalis-Software-Abonnementpreis anbieten.",
    codeLabel: "Code",
  },
  faq: {
    title: publicPages.de.faq.title,
    items: publicPages.de.faq.sections.map(s => ({ q: s.title, a: s.text })),
  },
  footer: {
    title: "Dieses Jahr kümmern wir uns darum.",
    tagline: "Steuerkompetenz. Digitale Einfachheit.",
    copyright: `© 2026 ${COMPANY.name} · fiskalis.ch`,
    links: [
      { label: "AGB", href: "terms" },
      { label: "Datenschutz", href: "privacy" },
      { label: "Cookies", href: "cookies" },
    ],
  },
  stores: {
    appStore: { top: "Laden im", name: "App Store" },
    googlePlay: { top: "JETZT BEI", name: "Google Play" },
  },
  notFound: {
    title: "Seite nicht gefunden",
    text: "Diese Seite existiert nicht oder wurde verschoben.",
    back: "Zur Startseite",
  },
};
