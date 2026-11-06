ALTER TABLE "users" DROP CONSTRAINT "users_language_ck";--> statement-breakpoint
ALTER TABLE "dossiers" ALTER COLUMN "civil_status" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD COLUMN "device_label" text;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD COLUMN "last_used_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "document_types" ADD COLUMN "label_de" text;--> statement-breakpoint
ALTER TABLE "document_types" ADD COLUMN "label_it" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_language_ck" CHECK ("users"."language" in ('fr', 'en', 'de', 'it'));--> statement-breakpoint
-- German and Italian checklist labels (Swiss terminology). {firstName} is filled in by the server.
UPDATE "document_types" AS dt SET "label_de" = v."de", "label_it" = v."it"
FROM (VALUES
  ('last_year_tax_return', 'Steuererklärung des Vorjahres', 'Dichiarazione d’imposta dell’anno scorso'),
  ('last_year_tax_assessment', 'Veranlagungsverfügung und Schlussrechnung des Vorjahres', 'Decisione di tassazione e conteggio dell’anno scorso'),
  ('salary_certificate', 'Lohnausweis(e), auch für Nebenjobs', 'Certificato/i di salario, anche per lavoretti'),
  ('public_transport_pass', 'ÖV-Abonnement', 'Abbonamento dei trasporti pubblici'),
  ('self_employed_accounts', 'Bilanz und Erfolgsrechnung', 'Bilancio e conto economico'),
  ('self_employed_avs_statement', 'AHV-Beitragsabrechnung', 'Conteggio dei contributi AVS'),
  ('avs_ai_pensions', 'Rentenbescheinigungen AHV/IV', 'Attestazioni delle rendite AVS/AI'),
  ('pension_fund_annuities', 'Bescheinigungen der Pensionskasse und Leibrenten', 'Attestazioni della cassa pensioni e delle rendite vitalizie'),
  ('daily_allowances', 'Taggelder (Arbeitslosigkeit, Krankheit, Unfall)', 'Indennità giornaliere (disoccupazione, malattia, infortunio)'),
  ('non_working_avs_contributions', 'AHV-Beiträge für Nichterwerbstätige', 'Contributi AVS delle persone senza attività lucrativa'),
  ('spouse_salary_certificate', 'Lohnausweis von {firstName}', 'Certificato di salario di {firstName}'),
  ('spouse_self_employed_accounts', 'Bilanz und Erfolgsrechnung von {firstName}', 'Bilancio e conto economico di {firstName}'),
  ('spouse_pension_statements', 'Rentenbescheinigungen von {firstName}', 'Attestazioni delle rendite di {firstName}'),
  ('spouse_non_working_avs_contributions', 'AHV-Beiträge von {firstName} (nicht erwerbstätig)', 'Contributi AVS di {firstName} (senza attività lucrativa)'),
  ('survivor_pensions', 'Bescheinigungen der Hinterlassenenrenten', 'Attestazioni delle rendite per superstiti'),
  ('family_allowances', 'Erhaltene Familienzulagen', 'Assegni familiari ricevuti'),
  ('childcare_costs', 'Kinderbetreuungskosten (Kita, Tagesmutter, ausserschulische Betreuung)', 'Spese di custodia (asilo nido, mamma diurna, doposcuola)'),
  ('child_apprenticeship_salary', 'Lehrlingslohnausweis von {firstName}', 'Certificato di salario di apprendistato di {firstName}'),
  ('child_proof_of_studies', 'Ausbildungsbestätigung von {firstName}', 'Attestato di studio di {firstName}'),
  ('child_custody_agreement', 'Obhutsvereinbarung für {firstName}', 'Convenzione di custodia di {firstName}'),
  ('alimony_details', 'Unterhaltsbeiträge: Name, Adresse und Beträge', 'Alimenti: nome, indirizzo e importi'),
  ('health_insurance_tax_statement', 'Steuerbescheinigung Ihrer Krankenkasse', 'Attestazione fiscale della Sua cassa malati'),
  ('bank_statements', 'Auszüge aller Ihrer Konten per 31. Dezember (auch geschlossene Konten)', 'Estratti di tutti i Suoi conti al 31 dicembre (anche quelli chiusi)'),
  ('securities_tax_statement', 'Steuerauszug Ihres Wertschriftendepots', 'Estratto fiscale del Suo deposito titoli'),
  ('pillar3a_certificate', 'Bescheinigung Säule 3a', 'Attestazione 3° pilastro A'),
  ('lpp_buyin_certificate', 'Bescheinigung über den Einkauf in die Pensionskasse (BVG)', 'Attestazione di riscatto LPP'),
  ('life_insurance_surrender_value', 'Rückkaufswert der Lebensversicherung', 'Valore di riscatto dell’assicurazione sulla vita'),
  ('lump_sum_certificate', 'Bescheinigung über die Kapitalauszahlung', 'Attestazione del capitale'),
  ('medical_bills', 'Nicht erstattete Krankheitskosten (Rechnungen)', 'Fatture di spese mediche non rimborsate'),
  ('rental_agreement', 'Kopie des Mietvertrags', 'Copia del contratto di locazione'),
  ('mortgage_statement', 'Hypothekarzinsen und -saldo per 31. Dezember', 'Interessi e saldo ipotecario al 31 dicembre'),
  ('property_tax_valuation', 'Amtliche Schätzung der Liegenschaft', 'Stima ufficiale dell’immobile'),
  ('property_maintenance_statements', 'Unterhaltskosten und Abrechnungen Stockwerkeigentum', 'Spese di manutenzione e conteggi PPP'),
  ('renovation_invoices', 'Rechnungen für Renovationsarbeiten', 'Fatture dei lavori'),
  ('notarial_deed', 'Notarieller Vertrag (Kauf oder Verkauf)', 'Atto notarile (acquisto o vendita)'),
  ('rental_income_and_leases', 'Mieteinnahmen und Mietverträge', 'Affitti incassati e contratti di locazione'),
  ('debts_proof', 'Belege zu Krediten oder Schulden', 'Giustificativi di crediti o debiti'),
  ('donations_proof', 'Spendenbescheinigungen', 'Attestazioni di donazioni ad associazioni'),
  ('training_proof', 'Belege zur Weiterbildung', 'Giustificativi della formazione continua'),
  ('inheritance_proof', 'Belege zu Erbschaft oder Schenkung', 'Giustificativi dell’eredità o della donazione ricevuta'),
  ('lottery_proof', 'Belege zu Lotteriegewinnen', 'Giustificativi delle vincite alla lotteria'),
  ('vehicle_proof', 'Unterlagen zu Ihrem Fahrzeug', 'Documenti relativi al Suo veicolo'),
  ('abroad_proof', 'Belege zu Einkommen oder Vermögen im Ausland', 'Giustificativi di redditi o sostanza all’estero')
) AS v("code", "de", "it")
WHERE dt."code" = v."code";
