import type { Dictionary } from "../types";

// Swiss Standard German: "ss" instead of "ß", formal "Sie".
export const de: Dictionary = {
  meta: {
    title: "Fiskalis — Ihre Steuern, erledigt von einem Menschen",
    description:
      "Schicken Sie Ihre Unterlagen als Foto, Ihr Berater erstellt Ihre Steuererklärung. Rund 15 Minuten Ihrer Zeit, ohne Ausdrucken, ohne Termin vor Ort.",
  },
  nav: {
    links: [
      { label: "So funktioniert’s", section: "howItWorks" },
      { label: "Preise", section: "pricing" },
      { label: "Säule 3a", section: "pillar" },
      { label: "Weiterempfehlen", section: "referral" },
    ],
    getApp: "App laden",
    signIn: "Anmelden",
    languageLabel: "Sprache",
  },
  hero: {
    badgeYear: "2027",
    badge: "Steuererklärungen 2027 offen · FR · DE",
    titleBefore: "Ihre Steuern, erledigt von ",
    titleAccent: "einem Menschen",
    titleAfter: ". Bequem vom Sofa aus.",
    lead: {
      before:
        "Schicken Sie Ihre Unterlagen als Foto. Ihr Berater prüft jeden Abzug und antwortet Ihnen per Nachricht. Sie unterschreiben in der App. Rund ",
      strong: "15 Minuten",
      after: " Ihrer Zeit — ohne Ausdrucken, ohne Termin vor Ort.",
    },
    available: "Erhältlich für iPhone und Android",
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
      { title: "Danach nur noch Face ID oder Fingerabdruck", text: "In der App für iPhone und Android bleiben Sie angemeldet und öffnen sie mit Face ID oder Ihrem Fingerabdruck." },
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
    title: "Ein klarer Preis,",
    titleAccent: "im Voraus bekannt.",
    subtitle: "Bezahlen Sie online per Karte oder TWINT. Ihr Empfehlungsguthaben wird automatisch abgezogen.",
    plans: [
      { id: "simple", name: "Einfach", text: "Angestellt, eine einzige Einkommensquelle", featured: false },
      { id: "couple", name: "Paar", text: "Verheiratet oder eingetragen, mit oder ohne Kinder", featured: false },
      { id: "owner", name: "Eigentümer", text: "Hypothek, Eigenmietwert, Unterhaltskosten", featured: true },
      { id: "selfEmployed", name: "Selbstständig", text: "Selbstständige Erwerbstätigkeit", featured: false },
    ],
    currency: "CHF",
  },
  referral: {
    title: "20 CHF pro Freund.",
    titleAccent: "Wirklich.",
    text: "Teilen Sie Ihren Code. Sobald die Steuererklärung Ihres Freundes abgeschlossen und bezahlt ist, kommen 20 CHF in Ihr Guthaben — abgezogen von Ihrer nächsten Rechnung.",
    codeLabel: "Ihr Code",
  },
  faq: {
    title: "Häufige Fragen",
    items: [
      {
        q: "Sind meine Dokumente sicher?",
        a: "Sie werden bei der Übertragung und bei der Speicherung verschlüsselt, und nur Ihr Berater hat Zugriff darauf. Jeder Zugriff wird in einem unveränderbaren Protokoll festgehalten. Wir halten uns an das Schweizer Datenschutzgesetz (nDSG).",
      },
      { q: "Warum gibt es kein Passwort?", a: "Sie brauchen Fiskalis nur ein paar Mal im Jahr, und Passwörter vergisst man leicht – oder sie gelangen in falsche Hände. Stattdessen senden wir Ihnen einen 6-stelligen Code per E-Mail, der 10 Minuten gilt und nur einmal funktioniert. In der App bleiben Sie angemeldet und öffnen sie einfach mit Face ID oder Ihrem Fingerabdruck." },
      { q: "Muss ich wirklich nichts ausdrucken?", a: "[ANTWORT FOLGT]" },
      { q: "Welche Kantone decken Sie ab?", a: "[ANTWORT FOLGT — Kantone beim Start]" },
      { q: "Wie funktioniert das COLOS-Angebot «bis zu 10 Jahre»?", a: "[ANTWORT FOLGT — Angebotsbedingungen]" },
    ],
  },
  footer: {
    title: "Dieses Jahr kümmern wir uns darum.",
    tagline: "Die Treuhand mit menschlichem Gesicht",
    copyright: "© 2026 Fiskalis · fiskalis.ch",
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
