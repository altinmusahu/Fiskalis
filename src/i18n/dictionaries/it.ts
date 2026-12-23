import { COMPANY } from "@/lib/company";
import { publicPages } from "../public-pages";
import type { Dictionary } from "../types";

// Swiss Italian, formal "Lei".
export const it: Dictionary = {
  meta: {
    title: "Fiskalis — La competenza fiscale. La semplicità digitale.",
    description:
      "Affidi la Sua dichiarazione d’imposta a uno specialista: trasmetta i Suoi documenti, comunichi con il Suo consulente e firmi online. Circa 15 minuti del Suo tempo.",
  },
  nav: {
    links: [
      { label: "Come funziona", section: "howItWorks" },
      { label: "Prezzi", section: "pricing" },
      { label: "Passaparola", section: "referral" },
      { label: "FAQ", section: "faq" },
    ],
    getApp: "Scarica l’app",
    signIn: "Accedi",
    languageLabel: "Lingua",
  },
  hero: {
    badgeSeason: "Stagione fiscale 2027",
    badge: "Dichiarazione 2026",
    titleLine1: "Semplifichi le Sue imposte.",
    titleBefore: "Ottimizzi le Sue ",
    titleAccent: "deduzioni",
    titleAfter: ".",
    lead: [
      "Affidi la Sua dichiarazione d’imposta a uno specialista e benefici di un accompagnamento personalizzato, direttamente dal Suo smartphone.",
      "Trasmetta i Suoi documenti, comunichi con il Suo consulente e firmi la Sua dichiarazione online.",
    ],
    priceLine: "Persona sola: {price} IVA inclusa. Circa 15 minuti del Suo tempo.",
    benefits: [
      "Un consulente fiscale personale",
      "Deduzioni ottimizzate",
      "Prezzi trasparenti",
      "Nessuno spostamento necessario",
    ],
    cta: "Iniziare la mia dichiarazione",
    trust: ["Documenti cifrati", "Firma elettronica ZertES", "Conforme alla nLPD"],
    phone: {
      greeting: "Buongiorno Léa,",
      title: "Ancora 2 documenti e ci siamo.",
      remaining: "documenti mancanti",
      items: [
        { label: "Certificato di salario", done: false, icon: "doc" },
        { label: "Premi cassa malati", done: true, icon: "doc" },
        { label: "Spese di custodia dei figli", done: false, icon: "home" },
      ],
      cta: "Scatta una foto",
      chatName: "Perica",
      chat: "Le spese di custodia dei figli sono deducibili. Basta una foto della fattura!",
      tag: "Firmato con un gesto.",
    },
  },
  steps: {
    title: "Quattro passi.",
    titleAccent: "Zero raccoglitori.",
    intro:
      "Dall’iscrizione alla firma, tutto avviene nell’app. Il Suo consulente fa il lavoro della fiduciaria, Lei si gode la serata.",
    items: [
      {
        title: "Si iscriva",
        text: "Lingua, cantone, situazione. Le viene assegnato subito un consulente — con foto e nome.",
      },
      {
        title: "Fotografi i Suoi documenti",
        text: "Una checklist fatta per Lei. Ogni foto viene raddrizzata, classificata e archiviata nella Sua Fiskabox.",
      },
      {
        title: "Il Suo consulente verifica",
        text: "Controlla ogni deduzione, Le scrive se manca qualcosa e prepara la Sua dichiarazione.",
      },
      {
        title: "Lei firma. Fatto.",
        text: "Riepilogo chiaro, stima delle imposte, firma elettronica. La copia resta nella Sua Fiskabox.",
      },
    ],
  },
  advisor: {
    tag: "un nome vero",
    name: "Perica",
    role: "Il Suo consulente · FR · DE",
    exampleLabel: "Esempio di conversazione",
    conversation: [
      { from: "client", text: "A giugno ho cambiato lavoro. Cambia qualcosa?" },
      {
        from: "advisor",
        text: "Sì: mi servono entrambi i certificati di salario. Li ho aggiunti alla Sua checklist.",
      },
    ],
    title: "Non un chatbot.",
    titleAccent: "Una persona.",
    text: "Da Fiskalis ogni cliente ha un consulente dedicato. Vede tutto il Suo dossier, verifica ogni deduzione e risponde alle Sue domande per messaggio — in francese o in tedesco.",
    points: [
      "Risponde per messaggio, allegati compresi",
      "Le dice esattamente cosa manca",
      "Notifiche quando Le risponde",
    ],
  },
  fiskabox: {
    label: "Fiskabox",
    title: "Il cassetto delle carte che non trabocca mai.",
    text: "Una cassaforte digitale per tutto l’anno. Fotografi un documento appena arriva o inoltri un PDF per e-mail: viene classificato per tipo e anno fiscale, verificato dal Suo consulente e scaricabile in qualsiasi momento.",
    tiles: [
      { title: "Redditi", text: "Certificati di salario, rendite AVS/AI, indennità giornaliere" },
      { title: "Deduzioni", text: "3° pilastro A, cassa malati, custodia dei figli, donazioni" },
      { title: "Sostanza e debiti", text: "Estratti al 31.12, titoli, ipoteche" },
      { title: "Immobili", text: "Affitti incassati, spese di manutenzione, PPP" },
    ],
  },
  noPassword: {
    label: "Accesso",
    title: "Nessuna password.",
    titleAccent: "Solo la Sua e-mail.",
    text: "La dichiarazione si fa una volta all’anno: una password è solo una cosa in più da dimenticare. Fiskalis Le invia invece un codice monouso per e-mail. Lo stesso account funziona nell’app e sul web.",
    steps: [
      { title: "Inserisca la Sua e-mail", text: "Nuovo o già cliente, è lo stesso passaggio. Nessun modulo di registrazione." },
      { title: "Digiti il codice a 6 cifre", text: "Arriva per e-mail in pochi secondi, vale 10 minuti e funziona una sola volta." },
    ],
    whyTitle: "Perché nessuna password?",
    why: [
      "Niente da ricordare da un anno fiscale all’altro",
      "Nessuna password da indovinare, riutilizzare o rubare",
      "Dopo 5 codici errati, l’indirizzo viene bloccato per 15 minuti",
    ],
    mock: { codeTitle: "Controlli la Sua e-mail", codeSent: "Codice inviato a anna@example.ch", unlock: "Sblocca con Face ID", unlockHint: "o con l’impronta su Android" },
    web: "Al computer?",
    webLink: "Acceda dal web",
  },
  pillar: {
    badge: "In collaborazione con COLOS SA",
    title: "Apra un 3° pilastro A. La Sua dichiarazione è offerta ",
    titleAccent: "fino a 10 anni.",
    text: "Prenoti un appuntamento con un consulente COLOS SA direttamente nell’app — in video o in agenzia. Gli trasmettiamo solo il Suo nome, i Suoi contatti e l’orario scelto, mai i Suoi documenti fiscali.",
    cta: "Calcolo gratuito 3° pilastro",
    conditions: "A determinate condizioni — vedere le condizioni dell’offerta.",
    card: {
      label: "La Sua offerta",
      rows: [
        { label: "Dichiarazione 2027", value: "offerta", positive: false },
        { label: "Anni rimanenti", value: "9", positive: false },
        { label: "Contratto COLOS", value: "attivo", positive: true },
      ],
      caption: "Esempio di visualizzazione nell’app",
    },
  },
  pricing: {
    title: "Prezzi trasparenti.",
    titleAccent: "Competenza accessibile.",
    subtitle: "Scelga la formula adatta alla Sua situazione. Il Suo prezzo viene comunicato prima di qualsiasi impegno.",
    plans: [
      { id: "single", name: "Persona sola", featured: true },
      { id: "family", name: "Famiglia", featured: false },
      { id: "property", name: "Immobile", unit: "per immobile", featured: false },
      { id: "avsAi", name: "Pensionati e beneficiari AI", unit: "di sconto", featured: false },
    ],
    vatNote: "Tutti i nostri prezzi sono IVA inclusa, senza costi nascosti.",
    avsAiNote:
      "Tariffa agevolata AVS e AI: i pensionati e i beneficiari dell’assicurazione invalidità beneficiano di uno sconto di {discount}.",
  },
  referral: {
    title: "Inviti i Suoi amici.",
    titleAccent: "Risparmi sull’abbonamento.",
    text: "Le inviamo un codice personale per e-mail. Se qualcuno lo usa per iscriversi, possiamo proporLe un prezzo ridotto per l’abbonamento software Fiskalis.",
    codeLabel: "Code",
  },
  faq: {
    title: publicPages.it.faq.title,
    items: publicPages.it.faq.sections.map(s => ({ q: s.title, a: s.text })),
  },
  footer: {
    title: "Quest’anno ce ne occupiamo noi.",
    tagline: "La competenza fiscale. La semplicità digitale.",
    copyright: `© 2026 ${COMPANY.name} · fiskalis.ch`,
    links: [
      { label: "Condizioni generali", href: "terms" },
      { label: "Privacy", href: "privacy" },
      { label: "Cookie", href: "cookies" },
    ],
  },
  stores: {
    appStore: { top: "Scarica su", name: "App Store" },
    googlePlay: { top: "DISPONIBILE SU", name: "Google Play" },
  },
  notFound: {
    title: "Pagina non trovata",
    text: "Questa pagina non esiste o è stata spostata.",
    back: "Torna alla pagina iniziale",
  },
};
