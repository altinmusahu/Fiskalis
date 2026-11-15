import type { Locale } from "./config";

export type PublicPage = { title: string; description: string; sections: { title: string; text: string }[] };
export type PublicPageKey = "faq" | "referrals" | "privacy" | "terms" | "cookies";

// Legal copy remains a draft until the operator and processor details are confirmed.
export const legalNotice: Record<Locale, string> = {
  en: "Draft for review. Company identity, contact details, service providers, processing countries and retention periods must be confirmed before these legal texts are final.",
  fr: "Projet à valider. L’identité de l’entreprise, les coordonnées, les prestataires, les pays de traitement et les durées de conservation doivent être confirmés avant la finalisation de ces textes.",
  de: "Entwurf zur Prüfung. Unternehmensidentität, Kontaktdaten, Dienstleister, Verarbeitungsländer und Aufbewahrungsfristen müssen vor der Freigabe bestätigt werden.",
  it: "Bozza da verificare. Identità dell’impresa, contatti, fornitori, paesi di trattamento e tempi di conservazione devono essere confermati prima della versione definitiva.",
};

const en: Record<PublicPageKey, PublicPage> = {
  faq: {
    title: "Frequently asked questions",
    description: "Answers about your Swiss tax return with Fiskalis: documents, sign-in, advisors, Pillar 3a and referral discounts.",
    sections: [
      { title: "How does Fiskalis prepare my tax return?", text: "Create your account, tell us about your household and tax situation, and upload the documents on your personal checklist. Your advisor reviews your information, asks for anything missing and prepares your return for your review and signature." },
      { title: "Which documents should I prepare?", text: "Depending on your situation, you may need salary certificates, bank statements at 31 December, health insurance statements, Pillar 3a certificates and evidence of deductible expenses. Your checklist adapts to your answers; your advisor can request additional documents." },
      { title: "Do I need to print my documents?", text: "You can upload PDFs or readable photos from your phone or computer. Keep your originals: your advisor or the tax authority may need them for a specific document or procedure." },
      { title: "How do I sign in?", text: "Enter your email address to receive a one-time six-digit code. The code is valid for 10 minutes. Use the same account on your phone and computer." },
      { title: "Can Fiskalis handle my canton and situation?", text: "Tell us your canton and circumstances during onboarding. Ask your advisor to confirm service availability, the scope of the work and any filing deadline before relying on the service for your return." },
      { title: "How are my personal documents used?", text: "Your information is used to manage your account and prepare your tax dossier. Read our Privacy Policy for the categories of information, recipients and your data protection rights. Do not share your sign-in codes." },
      { title: "How does Pillar 3a fit into my tax return?", text: "If you made Pillar 3a contributions, upload your annual contribution certificate so your advisor can assess the deduction for your tax year and situation. See How it works for the optional COLOS SA offer; separate offer conditions apply." },
      { title: "How do referrals reduce my subscription price?", text: "We generate a personal referral code and email it to you. When someone signs up using your code, we can identify you as the referrer and offer a reduced price on your Fiskalis software subscription. The discount amount, duration and conditions are communicated with your offer; no fixed cash reward is promised." },
    ],
  },
  referrals: {
    title: "Refer friends. Save on your subscription.",
    description: "Receive your personal Fiskalis referral code by email, share it with friends and receive offers to reduce your software subscription price.",
    sections: [
      { title: "1. Receive your code by email", text: "We generate a personal referral code for you and send it to the email address associated with your Fiskalis account. If you have not received a code, ask your advisor through your account." },
      { title: "2. Share it with people you know", text: "Send your code to friends, family or colleagues interested in Fiskalis. Ask them to use your code when signing up so we can recognise that you referred them." },
      { title: "3. We recognise your referral", text: "When a new client signs up with your code, we can connect that registration to you. A referral does not give you access to their tax documents, financial information or account." },
      { title: "4. Receive a subscription offer", text: "We will make you offers that reduce the price of your Fiskalis software subscription. We communicate the discount amount, the subscription concerned, its duration and any eligibility conditions before it applies." },
      { title: "Clear conditions", text: "There is no guaranteed fixed discount or cash payment. Any limits, qualifying registrations and rules for combining offers are specified in the offer we send you. Share your code responsibly and only with people who want to hear from you." },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    description: "How Fiskalis handles account information, tax documents, communications and referrals, and how to exercise your privacy rights.",
    sections: [
      { title: "Who handles your information", text: "Fiskalis is the service responsible for the account and tax dossier described here. The registered operator’s full legal identity, postal address and dedicated privacy contact must be added to this notice. Existing clients can send privacy questions through their advisor in their account." },
      { title: "Information we process", text: "We process account and contact details, household information, tax circumstances, uploaded financial and tax documents, messages, consent records and technical records needed to operate the service. If you use a referral code, we record the relationship between that registration and the referrer." },
      { title: "Why we process it", text: "We use this information to authenticate you, manage your dossier, prepare and review your tax return, communicate with you, record your instructions, maintain security and administer referral offers. Optional reminders depend on your choices and can be changed in your account." },
      { title: "Recipients and optional partners", text: "Authorised staff and service providers may process information as needed to deliver the service, including hosting, email, document storage and signatures. Tax authorities receive information where required for an authorised filing or legal obligation. An optional COLOS SA appointment involves contact and appointment information, rather than sharing your tax dossier for marketing. The provider list, processing countries and any safeguards for international transfers must be confirmed in the final notice." },
      { title: "Retention and security", text: "We retain information for the purposes of the service and applicable legal record-keeping obligations, then delete or anonymise it when no longer needed. Exact retention periods and backup deletion schedules must be confirmed. Access controls and authentication help protect the service; protect your email account and never share a sign-in code." },
      { title: "Your rights", text: "Subject to applicable Swiss data protection law, you may request access to your personal data, correction of inaccurate information and deletion where no retention obligation applies. You may withdraw optional consent for future processing. Contact your advisor through your account while the dedicated privacy contact is being finalised. You can also contact the Swiss Federal Data Protection and Information Commissioner." },
      { title: "Cookies and changes", text: "The web service uses cookies for authentication and account preferences. See the Cookies page for more information. This policy will be updated when the service or its data processing changes; the final version will carry a publication date." },
    ],
  },
  terms: {
    title: "Terms and Conditions",
    description: "Terms for using Fiskalis, preparing a Swiss tax dossier, pricing, client responsibilities and referral subscription offers.",
    sections: [
      { title: "Service and agreement", text: "Fiskalis provides software for collecting tax information and communicating with an advisor. Tax preparation and representation depend on the scope you agree with Fiskalis and any separate mandate. The registered contracting entity, address and contact details must be confirmed before these terms are final." },
      { title: "Your account and information", text: "Provide accurate and complete information, use an email address you control and protect your sign-in codes. Only submit documents you are entitled to share, including information about other household members. Tell your advisor promptly about changes or errors." },
      { title: "Documents, deadlines and approval", text: "Supply requested documents in time and check your return before approving or signing it. Tell your advisor about deadlines and correspondence from the tax authority. Uploading documents alone does not confirm that a return has been filed or that an extension has been granted; obtain confirmation from your advisor." },
      { title: "Prices and subscription conditions", text: "The applicable scope, price and payment conditions must be communicated before you commit to a paid service. Any software subscription offer must state its billing period, renewal and cancellation conditions. Additional work requires an agreed scope and price. These terms do not establish an automatic renewal or an unspecified minimum commitment." },
      { title: "Referrals and promotional offers", text: "Fiskalis generates personal referral codes and sends them by email. Registrations using a code allow us to identify the referrer. We may offer that client a reduced software subscription price. The amount, duration, eligibility and combination rules are stated in the individual offer; there is no fixed cash entitlement. Pillar 3a and partner promotions have separate conditions and are not guaranteed by these terms." },
      { title: "Mandates and third parties", text: "You may need to sign a separate mandate before an advisor can represent you. Products or services from partners are subject to their own agreements. A tax estimate is not a binding assessment; the competent tax authority determines the final tax treatment." },
      { title: "Ending the service and raising concerns", text: "Contact your advisor through your account to discuss cancellation, a billing question or an error. The agreed offer and mandatory law govern any amounts due, refunds and cancellation rights. Ending your account does not remove legal obligations to retain particular records." },
      { title: "Responsibility and applicable law", text: "Each party remains responsible under applicable law and the agreed mandate. Nothing here excludes liability or rights that cannot legally be excluded. Swiss law applies, subject to mandatory protections and jurisdiction rules. Material changes will be communicated before they apply to an existing agreement." },
    ],
  },
  cookies: {
    title: "Cookies",
    description: "Learn about the cookies used for Fiskalis sign-in and tax year preferences.",
    sections: [
      { title: "Account cookies", text: "Fiskalis uses a session cookie to keep you signed in and a tax-year cookie to remember the dossier year you selected. These support account functionality." },
      { title: "Your choices", text: "You can remove or block cookies in your browser. Removing the session cookie signs you out; blocking it may prevent the account from working. The final privacy notice must confirm any additional tools and cookies before they are introduced." },
    ],
  },
};

function page(title: string, description: string, sections: [string, string][]): PublicPage {
  return { title, description, sections: sections.map(([title, text]) => ({ title, text })) };
}

const fr: Record<PublicPageKey, PublicPage> = {
  faq: page("Questions fréquentes", "Vos questions sur la déclaration fiscale avec Fiskalis : documents, connexion, pilier 3a et parrainage.", [
    ["Comment fonctionne Fiskalis ?", "Créez votre compte, décrivez votre ménage et votre situation fiscale, puis téléversez les documents de votre liste personnalisée. Votre conseiller vérifie le dossier et prépare votre déclaration pour votre validation et signature."],
    ["Quels documents préparer ?", "Selon votre situation : certificats de salaire, relevés bancaires au 31 décembre, attestations d’assurance maladie et du pilier 3a, justificatifs de frais déductibles. Votre conseiller peut demander des pièces complémentaires."],
    ["Faut-il imprimer les documents ?", "Vous pouvez envoyer des PDF ou des photos lisibles depuis votre téléphone ou ordinateur. Conservez les originaux : certaines démarches peuvent les exiger."],
    ["Comment me connecter ?", "Saisissez votre adresse e-mail pour recevoir un code à six chiffres valable dix minutes. Le même compte fonctionne sur téléphone et ordinateur."],
    ["Mon canton et ma situation sont-ils pris en charge ?", "Indiquez votre canton lors de l’inscription. Faites confirmer la disponibilité, le périmètre du service et les délais par votre conseiller avant de lui confier votre déclaration."],
    ["Comment mes documents sont-ils utilisés ?", "Vos informations servent à gérer votre compte et votre dossier fiscal. Consultez la politique de confidentialité pour les destinataires et vos droits. Ne partagez jamais vos codes de connexion."],
    ["Comment déclarer le pilier 3a ?", "Envoyez votre attestation annuelle de cotisations. Votre conseiller examine la déduction selon votre situation et l’année fiscale. L’offre facultative COLOS SA est présentée dans Comment ça marche et relève de conditions distinctes."],
    ["Comment profiter du parrainage ?", "Nous générons votre code personnel et vous l’envoyons par e-mail. Lorsqu’une personne s’inscrit avec ce code, nous identifions votre parrainage et vous proposons une réduction sur l’abonnement au logiciel. Le montant, la durée et les conditions figurent dans votre offre, sans prime fixe en espèces."],
  ]),
  referrals: page("Parrainez vos proches. Réduisez votre abonnement.", "Recevez votre code Fiskalis par e-mail et profitez d’offres sur votre abonnement au logiciel en parrainant de nouveaux clients.", [
    ["1. Recevez votre code par e-mail", "Nous générons un code personnel et l’envoyons à l’adresse de votre compte Fiskalis. Si vous ne l’avez pas reçu, contactez votre conseiller depuis votre compte."],
    ["2. Partagez votre code", "Transmettez-le à vos proches intéressés par Fiskalis et invitez-les à l’utiliser lors de leur inscription."],
    ["3. Nous identifions votre parrainage", "L’inscription avec votre code nous permet de vous identifier comme parrain. Vous n’avez pas accès aux documents fiscaux ni au compte de la personne parrainée."],
    ["4. Recevez une offre", "Nous vous proposerons une réduction du prix de votre abonnement au logiciel Fiskalis. Le montant, l’abonnement concerné, la durée et les conditions vous seront communiqués avant application."],
    ["Des conditions claires", "Aucun montant fixe ni versement en espèces n’est garanti. Les inscriptions éligibles, les limites et le cumul éventuel sont précisés dans votre offre. Partagez votre code uniquement avec des personnes qui souhaitent le recevoir."],
  ]),
  privacy: page("Politique de confidentialité", "Le traitement de vos données de compte, documents fiscaux, échanges et parrainages chez Fiskalis.", [
    ["Responsable du traitement", "Fiskalis gère le compte et le dossier fiscal décrits ici. L’identité juridique complète de l’exploitant, son adresse postale et son contact dédié à la protection des données restent à confirmer. Les clients peuvent contacter leur conseiller depuis leur compte."],
    ["Données et finalités", "Nous traitons les coordonnées, informations du ménage, données fiscales, documents, messages, consentements et journaux techniques nécessaires au service. Ces données servent à vous authentifier, préparer votre déclaration, communiquer avec vous et administrer les offres de parrainage. Les rappels facultatifs dépendent de vos choix."],
    ["Destinataires et transferts", "Le personnel autorisé et les prestataires nécessaires au service peuvent traiter les données : hébergement, e-mail, stockage et signatures. Les autorités fiscales reçoivent les informations dans le cadre d’un dépôt autorisé ou d’une obligation légale. Un rendez-vous facultatif COLOS SA implique vos coordonnées et le créneau choisi, sans transmission du dossier fiscal à des fins marketing. La liste des prestataires, les pays et les garanties de transfert doivent être confirmés."],
    ["Conservation et sécurité", "Les données sont conservées selon les besoins du service et les obligations légales, puis supprimées ou anonymisées. Les durées précises et délais de suppression des sauvegardes restent à confirmer. Protégez votre messagerie et vos codes de connexion."],
    ["Vos droits", "Selon le droit suisse applicable, vous pouvez demander l’accès à vos données, leur rectification et leur suppression lorsque aucune obligation de conservation ne s’y oppose. Vous pouvez retirer un consentement facultatif pour l’avenir. Contactez votre conseiller depuis votre compte ; vous pouvez aussi vous adresser au Préposé fédéral à la protection des données et à la transparence."],
    ["Cookies et modifications", "Des cookies permettent la connexion et mémorisent les préférences du compte. Consultez la page Cookies. La politique sera actualisée si les traitements changent ; sa version définitive portera une date de publication."],
  ]),
  terms: page("Conditions générales", "Les conditions d’utilisation de Fiskalis, les responsabilités, les prix et les offres de parrainage.", [
    ["Service et contrat", "Fiskalis fournit un logiciel de collecte d’informations fiscales et de communication avec un conseiller. La préparation et la représentation fiscales dépendent du périmètre convenu et d’un éventuel mandat distinct. L’identité juridique, l’adresse et les coordonnées du cocontractant restent à confirmer."],
    ["Vos responsabilités", "Fournissez des informations complètes et exactes, utilisez une adresse e-mail que vous contrôlez et protégez vos codes. Vous devez être autorisé à partager les documents des membres du ménage. Signalez rapidement les erreurs et changements."],
    ["Documents et délais", "Transmettez les pièces à temps et vérifiez votre déclaration avant signature. Informez votre conseiller des délais et courriers des autorités. Le téléversement ne confirme ni le dépôt ni une prolongation : demandez une confirmation."],
    ["Prix et abonnement", "Le périmètre, le prix et les modalités de paiement doivent être communiqués avant tout engagement payant. Toute offre d’abonnement doit préciser la période de facturation, le renouvellement et la résiliation. Les travaux supplémentaires nécessitent un accord sur le périmètre et le prix. Ces textes ne créent pas de renouvellement automatique."],
    ["Parrainage et partenaires", "Les codes personnels sont envoyés par e-mail. Une inscription avec votre code permet d’identifier votre parrainage et peut donner lieu à une offre réduisant le prix de votre abonnement. Le montant, la durée, l’éligibilité et le cumul figurent dans l’offre individuelle ; aucune prime fixe en espèces n’est garantie. Les offres pilier 3a et partenaires ont leurs propres conditions."],
    ["Mandat et résultat fiscal", "Un mandat distinct peut être requis pour la représentation. Les services partenaires relèvent de leurs contrats. Une estimation fiscale n’est pas une taxation définitive : l’autorité compétente décide du traitement fiscal."],
    ["Fin du service et réclamations", "Contactez votre conseiller depuis votre compte pour une résiliation, une question de facturation ou une erreur. Les montants dus, remboursements et droits de résiliation dépendent de l’offre convenue et du droit impératif. Certaines obligations de conservation subsistent après la fermeture du compte."],
    ["Responsabilité et droit applicable", "Chaque partie reste responsable selon le droit applicable et le mandat convenu. Aucun droit impératif n’est exclu. Le droit suisse s’applique sous réserve des protections et règles de compétence impératives. Les modifications importantes seront communiquées avant leur application à un contrat existant."],
  ]),
  cookies: page("Cookies", "Les cookies de connexion et de sélection de l’année fiscale de Fiskalis.", [
    ["Cookies du compte", "Un cookie de session conserve votre connexion ; un cookie d’année fiscale mémorise l’année du dossier sélectionné."],
    ["Vos choix", "Vous pouvez supprimer ou bloquer les cookies dans votre navigateur. Supprimer le cookie de session vous déconnecte ; le bloquer peut empêcher le compte de fonctionner. Tout outil ou cookie supplémentaire devra être précisé dans la politique définitive."],
  ]),
};

const de: Record<PublicPageKey, PublicPage> = {
  faq: page("Häufige Fragen", "Antworten zur Schweizer Steuererklärung mit Fiskalis: Unterlagen, Anmeldung, Säule 3a und Empfehlungen.", [
    ["Wie funktioniert Fiskalis?", "Erstellen Sie Ihr Konto, beschreiben Sie Ihren Haushalt und Ihre Steuersituation und laden Sie die Unterlagen Ihrer persönlichen Checkliste hoch. Ihre Beratung prüft das Dossier und bereitet die Erklärung zur Kontrolle und Unterschrift vor."],
    ["Welche Unterlagen brauche ich?", "Je nach Situation benötigen Sie Lohnausweise, Bankauszüge per 31. Dezember, Krankenkassen- und Säule-3a-Bescheinigungen sowie Belege für Abzüge. Weitere Unterlagen können angefordert werden."],
    ["Muss ich etwas ausdrucken?", "Sie können PDFs oder lesbare Fotos hochladen. Bewahren Sie Originale auf, da diese für bestimmte Verfahren erforderlich sein können."],
    ["Wie melde ich mich an?", "Geben Sie Ihre E-Mail-Adresse ein. Sie erhalten einen sechsstelligen Einmalcode, der zehn Minuten gültig ist. Dasselbe Konto funktioniert auf dem Smartphone und Computer."],
    ["Wird mein Kanton unterstützt?", "Geben Sie Ihren Kanton und Ihre Situation bei der Registrierung an. Lassen Sie Verfügbarkeit, Leistungsumfang und Einreichefrist von Ihrer Beratung bestätigen."],
    ["Wie werden meine Dokumente verwendet?", "Ihre Angaben dienen der Kontoverwaltung und der Vorbereitung Ihres Steuerdossiers. Die Datenschutzerklärung beschreibt Empfänger und Rechte. Teilen Sie keine Anmeldecodes."],
    ["Wie berücksichtige ich die Säule 3a?", "Laden Sie die jährliche Beitragsbescheinigung hoch. Ihre Beratung prüft den Abzug für Ihr Steuerjahr und Ihre Situation. Das freiwillige Angebot von COLOS SA wird unter So funktioniert’s erläutert; separate Bedingungen gelten."],
    ["Wie spare ich durch Empfehlungen?", "Wir erstellen Ihren persönlichen Code und senden ihn per E-Mail. Registriert sich jemand damit, erkennen wir Ihre Empfehlung und können Ihnen einen günstigeren Software-Abonnementpreis anbieten. Höhe, Dauer und Bedingungen stehen im Angebot; eine feste Barprämie ist nicht zugesichert."],
  ]),
  referrals: page("Weiterempfehlen und beim Abonnement sparen.", "Erhalten Sie Ihren Fiskalis-Code per E-Mail und Angebote für einen günstigeren Software-Abonnementpreis.", [
    ["1. Code per E-Mail erhalten", "Wir erstellen Ihren persönlichen Code und senden ihn an die E-Mail-Adresse Ihres Fiskalis-Kontos. Fehlt der Code, fragen Sie Ihre Beratung über Ihr Konto."],
    ["2. Code weitergeben", "Teilen Sie den Code mit interessierten Freunden, Angehörigen oder Kollegen. Diese sollen ihn bei der Registrierung verwenden."],
    ["3. Empfehlung zuordnen", "Eine Registrierung mit Ihrem Code lässt sich Ihnen zuordnen. Sie erhalten dadurch keinen Zugriff auf Steuerdokumente, Finanzdaten oder das Konto der geworbenen Person."],
    ["4. Angebot erhalten", "Wir machen Ihnen Angebote zur Senkung Ihres Fiskalis-Software-Abonnementpreises. Höhe, betroffenes Abonnement, Dauer und Voraussetzungen werden vor der Anwendung mitgeteilt."],
    ["Klare Bedingungen", "Es gibt keinen garantierten festen Rabatt und keine zugesicherte Barauszahlung. Berechtigte Registrierungen, Grenzen und Kombinationsregeln stehen im Angebot. Teilen Sie den Code nur mit Personen, die ihn erhalten möchten."],
  ]),
  privacy: page("Datenschutzerklärung", "Wie Fiskalis Kontodaten, Steuerunterlagen, Nachrichten und Empfehlungen verarbeitet.", [
    ["Verantwortliche Stelle", "Fiskalis betreibt das hier beschriebene Konto und Steuerdossier. Vollständige rechtliche Identität, Postanschrift und Datenschutzkontakt des Betreibers müssen noch bestätigt werden. Bestehende Kunden können ihre Beratung über das Konto kontaktieren."],
    ["Daten und Zwecke", "Wir verarbeiten Kontakt- und Kontodaten, Haushalts- und Steuerangaben, Dokumente, Nachrichten, Einwilligungen und notwendige technische Protokolle. Dies dient Anmeldung, Dossierverwaltung, Steuererklärung, Kommunikation, Sicherheit und Empfehlungsangeboten. Freiwillige Erinnerungen richten sich nach Ihren Einstellungen."],
    ["Empfänger und Ausland", "Berechtigte Mitarbeitende und erforderliche Dienstleister für Hosting, E-Mail, Speicherung und Unterschriften können Daten verarbeiten. Steuerbehörden erhalten Angaben für autorisierte Einreichungen oder gesetzliche Pflichten. Für einen freiwilligen COLOS-SA-Termin werden Kontakt- und Termindaten verwendet, nicht das Steuerdossier für Werbung. Dienstleister, Verarbeitungsländer und Garantien für Auslandübermittlungen müssen noch bestätigt werden."],
    ["Aufbewahrung und Sicherheit", "Daten werden für die Leistung und gesetzliche Aufbewahrungspflichten gespeichert und anschliessend gelöscht oder anonymisiert. Genaue Fristen und Löschzyklen der Sicherungskopien sind noch zu bestätigen. Schützen Sie Ihr E-Mail-Konto und Ihre Anmeldecodes."],
    ["Ihre Rechte", "Nach anwendbarem Schweizer Datenschutzrecht können Sie Auskunft, Berichtigung und Löschung verlangen, soweit keine Aufbewahrungspflicht entgegensteht. Freiwillige Einwilligungen können Sie für die Zukunft widerrufen. Wenden Sie sich über Ihr Konto an Ihre Beratung oder an den Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten."],
    ["Cookies und Änderungen", "Cookies ermöglichen die Anmeldung und Kontoeinstellungen. Weitere Informationen stehen auf der Cookies-Seite. Bei Änderungen der Verarbeitung wird diese Erklärung aktualisiert; die endgültige Fassung erhält ein Veröffentlichungsdatum."],
  ]),
  terms: page("Allgemeine Geschäftsbedingungen", "Bedingungen für Fiskalis, Steuerdossiers, Preise, Pflichten und Empfehlungsangebote.", [
    ["Leistung und Vertrag", "Fiskalis bietet Software zum Sammeln von Steuerinformationen und zur Kommunikation mit einer Beratung. Steuererstellung und Vertretung richten sich nach dem vereinbarten Umfang und einem allfälligen separaten Mandat. Rechtliche Identität, Anschrift und Kontakt des Vertragspartners müssen noch bestätigt werden."],
    ["Ihre Pflichten", "Machen Sie vollständige und korrekte Angaben und schützen Sie Ihr E-Mail-Konto sowie Ihre Codes. Übermitteln Sie nur Unterlagen, die Sie teilen dürfen, auch bei Haushaltsmitgliedern. Melden Sie Änderungen und Fehler umgehend."],
    ["Unterlagen und Fristen", "Liefern Sie Belege rechtzeitig und prüfen Sie die Erklärung vor der Unterschrift. Informieren Sie Ihre Beratung über Fristen und Behördenpost. Ein Upload bestätigt weder die Einreichung noch eine Fristverlängerung; lassen Sie dies bestätigen."],
    ["Preise und Abonnement", "Umfang, Preis und Zahlungsbedingungen werden vor einer kostenpflichtigen Beauftragung mitgeteilt. Abonnementangebote müssen Abrechnungsperiode, Verlängerung und Kündigung nennen. Zusatzarbeiten erfordern eine Vereinbarung zu Umfang und Preis. Diese Bedingungen begründen keine automatische Verlängerung."],
    ["Empfehlungen und Partnerangebote", "Persönliche Codes werden per E-Mail versandt. Registrierungen mit Ihrem Code ermöglichen eine Zuordnung und können zu einem günstigeren Software-Abonnementangebot führen. Höhe, Dauer, Berechtigung und Kombination stehen im jeweiligen Angebot; eine feste Barprämie besteht nicht. Säule-3a- und Partnerangebote haben eigene Bedingungen."],
    ["Mandat und Steuerentscheid", "Für eine Vertretung kann ein separates Mandat nötig sein. Partnerleistungen unterliegen eigenen Verträgen. Eine Steuerschätzung ist keine verbindliche Veranlagung; darüber entscheidet die zuständige Behörde."],
    ["Beendigung und Anliegen", "Kontaktieren Sie Ihre Beratung im Konto bei Kündigung, Rechnungsfragen oder Fehlern. Vergütung, Rückerstattung und Kündigung richten sich nach dem Angebot und zwingendem Recht. Aufbewahrungspflichten können nach Kontoschliessung fortbestehen."],
    ["Haftung und Recht", "Die Parteien bleiben nach anwendbarem Recht und vereinbartem Mandat verantwortlich. Zwingende Rechte und Haftung werden nicht ausgeschlossen. Schweizer Recht gilt unter Vorbehalt zwingender Schutz- und Gerichtsstandsregeln. Wesentliche Änderungen werden vor Anwendung auf bestehende Verträge mitgeteilt."],
  ]),
  cookies: page("Cookies", "Cookies für Anmeldung und Steuerjahrauswahl bei Fiskalis.", [
    ["Kontofunktionen", "Ein Sitzungscookie hält Sie angemeldet. Ein Steuerjahrcookie speichert das ausgewählte Dossierjahr."],
    ["Ihre Auswahl", "Sie können Cookies im Browser löschen oder sperren. Das Löschen des Sitzungscookies meldet Sie ab; eine Sperre kann die Kontonutzung verhindern. Zusätzliche Werkzeuge oder Cookies müssen in der endgültigen Erklärung genannt werden."],
  ]),
};

const it: Record<PublicPageKey, PublicPage> = {
  faq: page("Domande frequenti", "Risposte sulla dichiarazione fiscale con Fiskalis: documenti, accesso, pilastro 3a e passaparola.", [
    ["Come funziona Fiskalis?", "Crei il Suo conto, descriva il nucleo familiare e la situazione fiscale e carichi i documenti della lista personalizzata. Il consulente verifica il dossier e prepara la dichiarazione per il Suo controllo e la firma."],
    ["Quali documenti servono?", "Secondo la situazione: certificati di salario, estratti bancari al 31 dicembre, attestazioni della cassa malati e del pilastro 3a e giustificativi delle spese deducibili. Il consulente può chiedere altri documenti."],
    ["Devo stampare qualcosa?", "Può caricare PDF o foto leggibili dal telefono o computer. Conservi gli originali: alcune procedure possono richiederli."],
    ["Come accedo al conto?", "Inserisca l’e-mail per ricevere un codice monouso di sei cifre valido dieci minuti. Lo stesso conto funziona su telefono e computer."],
    ["Il mio cantone è coperto?", "Indichi cantone e situazione durante l’iscrizione. Chieda al consulente di confermare disponibilità, prestazioni e termini di inoltro."],
    ["Come vengono usati i documenti?", "I dati servono a gestire il conto e preparare il dossier fiscale. L’informativa sulla privacy descrive destinatari e diritti. Non condivida i codici di accesso."],
    ["Come dichiarare il pilastro 3a?", "Carichi l’attestazione annuale dei contributi. Il consulente esamina la deduzione in base all’anno fiscale e alla Sua situazione. L’offerta facoltativa COLOS SA è descritta in Come funziona, con condizioni separate."],
    ["Come risparmio con il passaparola?", "Generiamo un codice personale e lo inviamo per e-mail. Se qualcuno si iscrive con il codice, possiamo riconoscere la Sua segnalazione e proporre un prezzo ridotto per l’abbonamento software. Importo, durata e condizioni sono comunicati nell’offerta; nessun premio fisso in denaro è garantito."],
  ]),
  referrals: page("Inviti i Suoi amici. Risparmi sull’abbonamento.", "Riceva il codice Fiskalis per e-mail e offerte per ridurre il prezzo dell’abbonamento software grazie alle Sue segnalazioni.", [
    ["1. Riceva il codice per e-mail", "Generiamo un codice personale e lo inviamo all’e-mail del Suo conto Fiskalis. Se non l’ha ricevuto, contatti il consulente dal conto."],
    ["2. Condivida il codice", "Lo invii ad amici, familiari o colleghi interessati e chieda loro di usarlo al momento dell’iscrizione."],
    ["3. Riconosciamo la segnalazione", "L’iscrizione con il codice permette di identificarLa come referente. Non dà accesso ai documenti fiscali, ai dati finanziari o al conto della persona invitata."],
    ["4. Riceva un’offerta", "Le proporremo offerte per ridurre il prezzo del Suo abbonamento software Fiskalis. Importo, abbonamento interessato, durata e requisiti saranno comunicati prima dell’applicazione."],
    ["Condizioni chiare", "Non è garantito uno sconto fisso né un pagamento in denaro. Iscrizioni ammesse, limiti e cumulabilità sono indicati nell’offerta. Condivida il codice solo con chi desidera riceverlo."],
  ]),
  privacy: page("Informativa sulla privacy", "Come Fiskalis tratta dati del conto, documenti fiscali, messaggi e segnalazioni.", [
    ["Titolare del trattamento", "Fiskalis gestisce il conto e il dossier descritti qui. Identità giuridica completa, indirizzo postale e contatto privacy dell’operatore devono ancora essere confermati. I clienti possono contattare il consulente dal proprio conto."],
    ["Dati e finalità", "Trattiamo contatti, dati del conto e del nucleo familiare, informazioni fiscali, documenti, messaggi, consensi e registri tecnici necessari. Servono ad autenticazione, gestione del dossier, dichiarazione, comunicazione, sicurezza e offerte di passaparola. I promemoria facoltativi dipendono dalle Sue scelte."],
    ["Destinatari e trasferimenti", "Personale autorizzato e fornitori necessari per hosting, e-mail, archiviazione e firme possono trattare i dati. Le autorità fiscali ricevono informazioni per inoltri autorizzati o obblighi legali. Un appuntamento facoltativo COLOS SA comporta dati di contatto e orario, senza condivisione del dossier per marketing. Fornitori, paesi e garanzie per trasferimenti esteri devono essere confermati."],
    ["Conservazione e sicurezza", "Conserviamo i dati per il servizio e gli obblighi legali, poi li cancelliamo o anonimizziamo. Durate precise e cancellazione delle copie di sicurezza sono da confermare. Protegga la Sua e-mail e non condivida i codici di accesso."],
    ["I Suoi diritti", "Secondo il diritto svizzero applicabile può chiedere accesso, rettifica e cancellazione, salvo obblighi di conservazione. Può revocare i consensi facoltativi per il futuro. Contatti il consulente dal conto o l’Incaricato federale della protezione dei dati e della trasparenza."],
    ["Cookie e modifiche", "I cookie permettono l’accesso e le preferenze del conto. Consulti la pagina Cookie. L’informativa sarà aggiornata quando cambiano i trattamenti; la versione definitiva avrà una data di pubblicazione."],
  ]),
  terms: page("Condizioni generali", "Condizioni di utilizzo di Fiskalis, responsabilità, prezzi e offerte di passaparola.", [
    ["Servizio e contratto", "Fiskalis fornisce software per raccogliere informazioni fiscali e comunicare con un consulente. Preparazione e rappresentanza dipendono dalle prestazioni concordate e da un eventuale mandato separato. Identità giuridica, indirizzo e contatti della controparte devono essere confermati."],
    ["Responsabilità del cliente", "Fornisca informazioni complete e corrette e protegga e-mail e codici. Trasmetta solo documenti che è autorizzato a condividere, anche per i familiari. Comunichi tempestivamente errori e cambiamenti."],
    ["Documenti e scadenze", "Invii i documenti in tempo e controlli la dichiarazione prima della firma. Informi il consulente di scadenze e lettere delle autorità. Il caricamento non conferma l’inoltro né una proroga: chieda conferma."],
    ["Prezzi e abbonamento", "Prestazioni, prezzo e pagamento devono essere comunicati prima dell’impegno a pagamento. Le offerte di abbonamento devono precisare periodo di fatturazione, rinnovo e disdetta. Attività aggiuntive richiedono un accordo su prestazioni e prezzo. Questi testi non stabiliscono un rinnovo automatico."],
    ["Passaparola e partner", "I codici personali sono inviati per e-mail. Le iscrizioni con il codice permettono di riconoscere il referente e possono portare a un’offerta ridotta per l’abbonamento software. Importo, durata, requisiti e cumulabilità sono indicati nell’offerta; nessun premio fisso in denaro è garantito. Pilastro 3a e promozioni partner hanno condizioni separate."],
    ["Mandato e decisione fiscale", "La rappresentanza può richiedere un mandato separato. I partner applicano i propri contratti. Una stima fiscale non è una tassazione vincolante: decide l’autorità competente."],
    ["Fine del servizio e reclami", "Contatti il consulente dal conto per disdetta, fatture o errori. Importi dovuti, rimborsi e diritti di disdetta dipendono dall’offerta e dal diritto imperativo. Gli obblighi di conservazione possono continuare dopo la chiusura del conto."],
    ["Responsabilità e diritto applicabile", "Ciascuna parte resta responsabile secondo la legge e il mandato concordato. Nessun diritto imperativo è escluso. Si applica il diritto svizzero, salve protezioni e competenze imperative. Le modifiche sostanziali saranno comunicate prima di applicarle ai contratti esistenti."],
  ]),
  cookies: page("Cookie", "I cookie per l’accesso e la selezione dell’anno fiscale di Fiskalis.", [
    ["Funzioni del conto", "Un cookie di sessione mantiene l’accesso e un cookie dell’anno fiscale ricorda l’anno del dossier selezionato."],
    ["Le Sue scelte", "Può cancellare o bloccare i cookie nel browser. Cancellare il cookie di sessione disconnette il conto; bloccarlo può impedirne l’uso. Altri strumenti o cookie dovranno essere descritti nell’informativa definitiva."],
  ]),
};

const legalDetails: Record<Locale, PublicPage["sections"]> = {
  en: [
    { title: "Company and contact details", text: "Registered company name: [XXXX]. Postal address: [XXXX]. Support email: [XXXX]. Privacy contact email: [XXXX]. Publication date: [XXXX]." },
    { title: "Providers and data processing details", text: "Hosting provider: [XXXX]. Other service providers: [XXXX]. Hosting and processing countries: [XXXX]. International transfer safeguards, where applicable: [XXXX]. Data retention periods: [XXXX]. Backup deletion schedule: [XXXX]." },
  ],
  fr: [
    { title: "Entreprise et coordonnées", text: "Raison sociale : [XXXX]. Adresse postale : [XXXX]. E-mail du support : [XXXX]. E-mail pour la protection des données : [XXXX]. Date de publication : [XXXX]." },
    { title: "Prestataires et traitement des données", text: "Hébergeur : [XXXX]. Autres prestataires : [XXXX]. Pays d’hébergement et de traitement : [XXXX]. Garanties de transfert international, le cas échéant : [XXXX]. Durées de conservation : [XXXX]. Délais de suppression des sauvegardes : [XXXX]." },
  ],
  de: [
    { title: "Unternehmen und Kontakt", text: "Eingetragener Firmenname: [XXXX]. Postanschrift: [XXXX]. Support-E-Mail: [XXXX]. Datenschutz-E-Mail: [XXXX]. Veröffentlichungsdatum: [XXXX]." },
    { title: "Dienstleister und Datenverarbeitung", text: "Hosting-Anbieter: [XXXX]. Weitere Dienstleister: [XXXX]. Hosting- und Verarbeitungsländer: [XXXX]. Garantien für internationale Übermittlungen, soweit erforderlich: [XXXX]. Aufbewahrungsfristen: [XXXX]. Löschfristen für Sicherungskopien: [XXXX]." },
  ],
  it: [
    { title: "Impresa e contatti", text: "Ragione sociale: [XXXX]. Indirizzo postale: [XXXX]. E-mail di assistenza: [XXXX]. E-mail per la privacy: [XXXX]. Data di pubblicazione: [XXXX]." },
    { title: "Fornitori e trattamento dei dati", text: "Fornitore di hosting: [XXXX]. Altri fornitori: [XXXX]. Paesi di hosting e trattamento: [XXXX]. Garanzie per trasferimenti internazionali, ove applicabili: [XXXX]. Tempi di conservazione: [XXXX]. Tempi di cancellazione delle copie di sicurezza: [XXXX]." },
  ],
};

export const publicPages: Record<Locale, Record<PublicPageKey, PublicPage>> = Object.fromEntries(
  Object.entries({ en, fr, de, it }).map(([locale, pages]) => {
    const [company, processing] = legalDetails[locale as Locale];
    return [locale, {
      ...pages,
      privacy: { ...pages.privacy, sections: [company, processing, ...pages.privacy.sections] },
      terms: { ...pages.terms, sections: [company, ...pages.terms.sections] },
      cookies: { ...pages.cookies, sections: [company, ...pages.cookies.sections] },
    }];
  }),
) as Record<Locale, Record<PublicPageKey, PublicPage>>;

export const publicLabels: Record<Locale, { faq: string; referrals: string; home: string; start: string; related: string }> = {
  en: { faq: "FAQ", referrals: "Referrals", home: "Home", start: "Sign in to Fiskalis", related: "Explore Fiskalis" },
  fr: { faq: "FAQ", referrals: "Parrainage", home: "Accueil", start: "Se connecter à Fiskalis", related: "Découvrir Fiskalis" },
  de: { faq: "FAQ", referrals: "Empfehlungen", home: "Startseite", start: "Bei Fiskalis anmelden", related: "Fiskalis entdecken" },
  it: { faq: "FAQ", referrals: "Passaparola", home: "Home", start: "Accedere a Fiskalis", related: "Scoprire Fiskalis" },
};
