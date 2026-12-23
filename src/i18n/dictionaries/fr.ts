import { COMPANY } from "@/lib/company";
import { publicPages } from "../public-pages";
import type { Dictionary } from "../types";

export const fr: Dictionary = {
  meta: {
    title: "Fiskalis — L’expertise fiscale. La simplicité digitale.",
    description:
      "Confiez votre déclaration fiscale à un spécialiste : transmettez vos documents, échangez avec votre conseiller et signez en ligne. Environ 15 minutes de votre temps.",
  },
  nav: {
    links: [
      { label: "Comment ça marche", section: "howItWorks" },
      { label: "Tarifs", section: "pricing" },
      { label: "Parrainage", section: "referral" },
      { label: "FAQ", section: "faq" },
    ],
    getApp: "Télécharger l’app",
    signIn: "Se connecter",
    languageLabel: "Langue",
  },
  hero: {
    badgeSeason: "Saison fiscale 2027",
    badge: "Déclaration 2026",
    titleLine1: "Simplifiez vos impôts.",
    titleBefore: "Optimisez vos ",
    titleAccent: "déductions",
    titleAfter: ".",
    lead: [
      "Confiez votre déclaration fiscale à un spécialiste et bénéficiez d’un accompagnement personnalisé, directement depuis votre smartphone.",
      "Transmettez vos documents, échangez avec votre conseiller et signez votre déclaration en ligne.",
    ],
    priceLine: "Personne seule : {price} TTC. Environ 15 minutes de votre temps.",
    benefits: [
      "Un conseiller fiscal personnel",
      "Des déductions optimisées",
      "Des tarifs transparents",
      "Aucun déplacement nécessaire",
    ],
    cta: "Commencer ma déclaration",
    trust: ["Documents chiffrés", "Signature électronique ZertES", "Conforme nLPD"],
    phone: {
      greeting: "Bonjour Léa,",
      title: "Plus que 2 documents et c’est bon.",
      remaining: "documents restants",
      items: [
        { label: "Certificat de salaire", done: false, icon: "doc" },
        { label: "Primes assurance maladie", done: true, icon: "doc" },
        { label: "Frais de garde", done: false, icon: "home" },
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
  noPassword: {
    label: "Connexion",
    title: "Pas de mot de passe.",
    titleAccent: "Juste votre e-mail.",
    text: "Vous faites vos impôts une fois par an : un mot de passe, c’est surtout une chose de plus à oublier. Fiskalis vous envoie plutôt un code à usage unique par e-mail. Le même compte fonctionne dans l’app et sur le web.",
    steps: [
      { title: "Saisissez votre e-mail", text: "Nouveau ou déjà client, c’est la même étape. Aucun formulaire d’inscription." },
      { title: "Tapez le code à 6 chiffres", text: "Il arrive par e-mail en quelques secondes, reste valable 10 minutes et ne sert qu’une fois." },
    ],
    whyTitle: "Pourquoi pas de mot de passe ?",
    why: [
      "Rien à retenir d’une année fiscale à l’autre",
      "Aucun mot de passe à deviner, réutiliser ou voler",
      "Après 5 codes erronés, l’adresse est bloquée 15 minutes",
    ],
    mock: { codeTitle: "Consultez vos e-mails", codeSent: "Code envoyé à anna@example.ch", unlock: "Déverrouiller avec Face ID", unlockHint: "ou votre empreinte sur Android" },
    web: "Sur ordinateur ?",
    webLink: "Se connecter sur le web",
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
        { label: "Déclaration 2027", value: "offerte", positive: false },
        { label: "Années restantes", value: "9", positive: false },
        { label: "Contrat COLOS", value: "actif", positive: true },
      ],
      caption: "Exemple d’affichage dans l’app",
    },
  },
  pricing: {
    title: "Des tarifs transparents.",
    titleAccent: "Une expertise accessible.",
    subtitle: "Choisissez la formule adaptée à votre situation. Votre prix est annoncé avant tout engagement.",
    plans: [
      { id: "single", name: "Personne seule", featured: true },
      { id: "family", name: "Famille", featured: false },
      { id: "property", name: "Bien immobilier", unit: "par bien", featured: false },
      { id: "avsAi", name: "Retraités et bénéficiaires AI", unit: "de réduction", featured: false },
    ],
    vatNote: "Tous nos prix sont TTC, sans frais cachés.",
    avsAiNote:
      "Tarif préférentiel AVS et AI : les retraités et les bénéficiaires de l’assurance-invalidité bénéficient d’une réduction de {discount}.",
  },
  referral: {
    title: "Parrainez vos proches.",
    titleAccent: "Réduisez votre abonnement.",
    text: "Nous vous envoyons un code personnel par e-mail. Si une personne l’utilise pour s’inscrire, nous pouvons vous proposer un abonnement au logiciel Fiskalis à prix réduit.",
    codeLabel: "Code",
  },
  faq: {
    title: publicPages.fr.faq.title,
    items: publicPages.fr.faq.sections.map(s => ({ q: s.title, a: s.text })),
  },
  footer: {
    title: "Cette année, on s’en occupe.",
    tagline: "L’expertise fiscale. La simplicité digitale.",
    copyright: `© 2026 ${COMPANY.name} · fiskalis.ch`,
    links: [
      { label: "Conditions générales", href: "terms" },
      { label: "Confidentialité", href: "privacy" },
      { label: "Cookies", href: "cookies" },
    ],
  },
  stores: {
    appStore: { top: "Télécharger dans l’", name: "App Store" },
    googlePlay: { top: "DISPONIBLE SUR", name: "Google Play" },
  },
  notFound: {
    title: "Page introuvable",
    text: "Cette page n’existe pas ou a été déplacée.",
    back: "Retour à l’accueil",
  },
};
