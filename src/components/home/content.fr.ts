/**
 * Homepage copy (French). A German version can be added as content.de.ts with
 * the same shape. Values in [BRACKETS] are placeholders still to be decided.
 */

/** Sign-up and login aren't built yet. */
export const LINKS = {
  signup: "#",
  login: "#",
  switchToFiskalis: "#",
  pillarCalculator: "#",
  pillarConditions: "#",
  terms: "#",
  privacy: "#",
  cookies: "#",
} as const;

export const homeFr = {
  meta: {
    title: "Fiskalis — Vos impôts, faits par un humain",
    description:
      "Envoyez vos documents en photo, votre conseiller fait votre déclaration d’impôts. Environ 15 minutes de votre temps, sans imprimer, sans vous déplacer.",
  },
  nav: {
    links: [
      { label: "Comment ça marche", href: "#comment-ca-marche" },
      { label: "Tarifs", href: "#tarifs" },
      { label: "3e pilier", href: "#troisieme-pilier" },
      { label: "Parrainage", href: "#parrainage" },
    ],
    login: "Se connecter",
    start: "Commencer",
  },
  hero: {
    badgeYear: "2025",
    badge: "Déclarations 2025 ouvertes · FR · DE",
    titleBefore: "Vos impôts, faits par ",
    titleAccent: "un humain",
    titleAfter: ". Depuis votre canapé.",
    lead: {
      before:
        "Envoyez vos documents en photo. Votre conseiller vérifie chaque déduction et vous répond par message. Vous signez dans l’app. Environ ",
      strong: "15 minutes",
      after: " de votre temps — sans imprimer, sans vous déplacer.",
    },
    primary: "Commencer ma déclaration",
    secondary: "Je passe à Fiskalis",
    trust: ["Documents chiffrés", "Signature électronique ZertES", "Conforme nLPD"],
    phone: {
      greeting: "Bonjour Léa,",
      title: "Plus que 2 documents et c’est bon.",
      items: [
        { label: "Certificat de salaire", done: false },
        { label: "Primes assurance maladie", done: true },
        { label: "Frais de garde", done: false },
      ],
      cta: "Prendre en photo",
      chatName: "Perica",
      chat: "Vos frais de garde sont déductibles. Une photo de la facture suffit !",
      tag: "Signé en 1 geste.",
    },
  },
  steps: {
    title: "Quatre étapes.",
    titleAccent: "Zéro classeur.",
    intro:
      "De l’inscription à la signature, tout se passe dans l’app. Votre conseiller fait le travail de fiduciaire, vous gardez votre soirée.",
    items: [
      {
        title: "Inscrivez-vous",
        text: "Langue, canton, situation. Un conseiller vous est attribué tout de suite — avec sa photo et son prénom.",
      },
      {
        title: "Photographiez vos papiers",
        text: "Une checklist faite pour vous. Chaque photo est redressée, classée et rangée dans votre Fiskabox.",
      },
      {
        title: "Votre conseiller vérifie",
        text: "Il contrôle chaque déduction, vous écrit s’il manque quelque chose, et prépare votre déclaration.",
      },
      {
        title: "Vous signez. C’est fini.",
        text: "Résumé clair, estimation d’impôt, signature électronique. La copie reste dans votre Fiskabox.",
      },
    ],
  },
  advisor: {
    tag: "un vrai prénom",
    name: "Perica",
    role: "Votre conseiller · FR · DE",
    exampleLabel: "Exemple de conversation",
    conversation: [
      { from: "client", text: "J’ai changé de travail en juin, ça change quelque chose ?" },
      {
        from: "advisor",
        text: "Oui : il me faut les deux certificats de salaire. Je les ai ajoutés à votre checklist.",
      },
    ],
    title: "Pas un chatbot.",
    titleAccent: "Une personne.",
    text: "Chez Fiskalis, chaque client a un conseiller dédié. Il voit votre dossier en entier, vérifie chaque déduction et répond à vos questions par message — en français ou en allemand.",
    points: [
      "Il répond par message, pièces jointes comprises",
      "Il vous dit précisément ce qui manque",
      "Notifications quand il vous répond",
    ],
  },
  fiskabox: {
    label: "Fiskabox",
    title: "Le tiroir à papiers qui ne déborde jamais.",
    text: "Un coffre-fort numérique pour toute l’année. Photographiez un document dès qu’il arrive, transférez un PDF par e-mail : il est classé par type et par année fiscale, vérifié par votre conseiller, téléchargeable à tout moment.",
    tiles: [
      { title: "Revenus", text: "Certificats de salaire, rentes AVS/AI, indemnités" },
      { title: "Déductions", text: "3e pilier A, assurance maladie, frais de garde, dons" },
      { title: "Fortune & dettes", text: "Relevés au 31.12, titres, hypothèques" },
      { title: "Immeubles", text: "Loyers encaissés, frais d’entretien, PPE" },
    ],
  },
  pillar: {
    badge: "En partenariat avec COLOS SA",
    title: "Ouvrez un 3e pilier A. Votre déclaration est offerte ",
    titleAccent: "jusqu’à 10 ans.",
    text: "Réservez un rendez-vous avec un conseiller COLOS SA directement dans l’app — en visio ou en agence. Nous ne lui transmettons que votre nom, votre contact et votre créneau, jamais vos documents fiscaux.",
    cta: "Calcul gratuit 3e pilier",
    conditions: "Sous conditions — voir les conditions de l’offre.",
    card: {
      label: "Votre offre",
      rows: [
        { label: "Déclaration 2025", value: "offerte", positive: false },
        { label: "Années restantes", value: "9", positive: false },
        { label: "Contrat COLOS", value: "actif", positive: true },
      ],
      caption: "Exemple d’affichage dans l’app",
    },
  },
  pricing: {
    title: "Un prix clair,",
    titleAccent: "annoncé avant.",
    subtitle: "Payez en ligne par carte ou TWINT. Votre cagnotte de parrainage est déduite automatiquement.",
    plans: [
      { name: "Simple", text: "Salarié·e, une seule source de revenu", price: "29.99", featured: false },
      { name: "Couple", text: "Mariés ou partenaires, avec ou sans enfants", price: "49.99", featured: false },
      { name: "Propriétaire", text: "Hypothèque, valeur locative, frais d’entretien", price: "69.99", featured: true },
      { name: "Indépendant", text: "Activité lucrative indépendante", price: "59.99", featured: false },
    ],
    currency: "CHF",
  },
  referral: {
    title: "20 CHF par ami.",
    titleAccent: "Pour de vrai.",
    text: "Partagez votre code. Quand la déclaration de votre ami est terminée et payée, 20 CHF arrivent dans votre cagnotte — déduits de votre prochaine facture.",
    codeLabel: "Votre code",
    code: "WELCOME20",
  },
  faq: {
    title: "Questions fréquentes",
    items: [
      {
        q: "Mes documents sont-ils en sécurité ?",
        a: "Ils sont chiffrés pendant l’envoi et au repos, et seul votre conseiller y a accès. Chaque consultation est enregistrée dans un journal non modifiable. Nous respectons la loi suisse sur la protection des données (nLPD).",
      },
      { q: "Je dois vraiment ne rien imprimer ?", a: "[RÉPONSE À RÉDIGER]" },
      { q: "Quels cantons couvrez-vous ?", a: "[RÉPONSE À RÉDIGER — cantons couverts au lancement]" },
      { q: "Comment fonctionne l’offre COLOS « jusqu’à 10 ans » ?", a: "[RÉPONSE À RÉDIGER — conditions de l’offre]" },
    ],
  },
  footer: {
    title: "Cette année, on s’en occupe.",
    tagline: "La fiduciaire à visage humain",
    cta: "Commencer ma déclaration",
    copyright: "© 2026 Fiskalis · fiskalis.ch",
    links: [
      { label: "Conditions générales", href: LINKS.terms },
      { label: "Confidentialité", href: LINKS.privacy },
      { label: "Cookies", href: LINKS.cookies },
      { label: "Deutsch", href: "#" },
    ],
  },
};

export type HomeContent = typeof homeFr;
