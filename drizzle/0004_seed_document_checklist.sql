-- Document checklist seed, from section 7 ("Liste des documents selon la situation")
-- of Fiskalis_App_Inscription_Dossier_Developpeurs.pdf (version of 5 November 2026).
-- One document type per document; rows listing several documents (separated by ";")
-- are split, which reproduces the prototype's "17 documents" for the example dossier.
-- To be validated canton by canton by an advisor (PDF p. 10).
-- Condition format: see ChecklistCondition in src/server/db/schema/checklist.ts.

INSERT INTO "document_types" ("code", "label_fr", "label_en") VALUES
  ('last_year_tax_return', 'Déclaration d’impôt de l’an dernier', 'Last year’s tax return'),
  ('last_year_tax_assessment', 'Décision de taxation et décompte de l’an dernier', 'Last year’s tax assessment and statement'),
  ('salary_certificate', 'Certificat(s) de salaire, aussi pour les petits jobs', 'Salary certificate(s), including side jobs'),
  ('public_transport_pass', 'Abonnement de transports publics', 'Public transport pass'),
  ('self_employed_accounts', 'Bilan et compte de résultat', 'Balance sheet and profit and loss account'),
  ('self_employed_avs_statement', 'Décompte des cotisations AVS', 'AHV/AVS contributions statement'),
  ('avs_ai_pensions', 'Attestations des rentes AVS/AI', 'AHV/AVS and disability (AI) pension statements'),
  ('pension_fund_annuities', 'Attestations de la caisse de pension et des rentes viagères', 'Pension fund and life annuity statements'),
  ('daily_allowances', 'Indemnités journalières (chômage, maladie, accident)', 'Daily allowances (unemployment, illness, accident)'),
  ('non_working_avs_contributions', 'Cotisations AVS des personnes sans activité', 'AHV/AVS contributions (not working)'),
  ('spouse_salary_certificate', 'Certificat de salaire de {firstName}', 'Salary certificate for {firstName}'),
  ('spouse_self_employed_accounts', 'Bilan et compte de résultat de {firstName}', 'Balance sheet and profit and loss account for {firstName}'),
  ('spouse_pension_statements', 'Attestations des rentes de {firstName}', 'Pension statements for {firstName}'),
  ('spouse_non_working_avs_contributions', 'Cotisations AVS de {firstName} (sans activité)', 'AHV/AVS contributions for {firstName} (not working)'),
  ('survivor_pensions', 'Attestations des rentes de survivant', 'Survivor’s pension statements'),
  ('family_allowances', 'Allocations familiales reçues', 'Family allowances received'),
  ('childcare_costs', 'Frais de garde (crèche, maman de jour, parascolaire)', 'Childcare costs (nursery, childminder, after-school care)'),
  ('child_apprenticeship_salary', 'Certificat de salaire d’apprentissage de {firstName}', 'Apprenticeship salary certificate for {firstName}'),
  ('child_proof_of_studies', 'Attestation d’études de {firstName}', 'Proof of studies for {firstName}'),
  ('child_custody_agreement', 'Convention de garde de {firstName}', 'Custody agreement for {firstName}'),
  ('alimony_details', 'Pensions alimentaires : nom, adresse et montants', 'Alimony: name, address and amounts'),
  ('health_insurance_tax_statement', 'Attestation fiscale de votre assurance maladie', 'Health insurer tax statement'),
  ('bank_statements', 'Relevés de vos comptes au 31 décembre (aussi les comptes fermés)', 'Statements of all your accounts at 31 December (including closed accounts)'),
  ('securities_tax_statement', 'Relevé fiscal de votre dépôt de titres', 'Tax statement for your securities account'),
  ('pillar3a_certificate', 'Attestation 3a', 'Pillar 3a certificate'),
  ('lpp_buyin_certificate', 'Attestation de rachat LPP', 'Pension fund (LPP) buy-in certificate'),
  ('life_insurance_surrender_value', 'Valeur de rachat de l’assurance vie', 'Life insurance surrender value'),
  ('lump_sum_certificate', 'Attestation du capital', 'Lump-sum capital certificate'),
  ('medical_bills', 'Factures de frais médicaux non remboursés', 'Unreimbursed medical bills'),
  ('rental_agreement', 'Copie du bail à loyer', 'Copy of your rental agreement'),
  ('mortgage_statement', 'Intérêts et solde hypothécaire au 31 décembre', 'Mortgage interest and balance at 31 December'),
  ('property_tax_valuation', 'Estimation fiscale du bien', 'Property tax valuation'),
  ('property_maintenance_statements', 'Frais d’entretien et décomptes PPE', 'Maintenance costs and condominium (PPE) statements'),
  ('renovation_invoices', 'Factures des travaux', 'Renovation invoices'),
  ('notarial_deed', 'Acte notarié (achat ou vente)', 'Notarial deed (purchase or sale)'),
  ('rental_income_and_leases', 'Loyers encaissés et baux', 'Rent received and leases'),
  ('debts_proof', 'Justificatifs des crédits ou dettes', 'Proof of loans or debts'),
  ('donations_proof', 'Justificatifs des dons à des associations', 'Receipts for donations to charities'),
  ('training_proof', 'Justificatifs de la formation continue', 'Proof of further training costs'),
  ('inheritance_proof', 'Justificatifs de l’héritage ou de la donation reçue', 'Proof of inheritance or gift received'),
  ('lottery_proof', 'Justificatifs des gains de loterie', 'Proof of lottery winnings'),
  ('vehicle_proof', 'Justificatifs concernant votre véhicule', 'Documents about your vehicle'),
  ('abroad_proof', 'Justificatifs des revenus ou biens à l’étranger', 'Proof of income or assets abroad')
ON CONFLICT ("code") DO NOTHING;
--> statement-breakpoint

INSERT INTO "document_rules" ("document_type_id", "canton_id", "condition")
SELECT dt."id", c."id", v."condition"::jsonb
FROM (VALUES
  -- New client
  ('last_year_tax_return', NULL, '{"scope":"dossier","all":[{"dossier":"clientType","in":["new"]}]}'),
  ('last_year_tax_assessment', NULL, '{"scope":"dossier","all":[{"dossier":"clientType","in":["new"]}]}'),
  -- Client's activity
  ('salary_certificate', NULL, '{"scope":"client","all":[{"situation":"work","in":["employed"]}]}'),
  ('public_transport_pass', NULL, '{"scope":"client","all":[{"situation":"work","in":["employed"]},{"situation":"commute","in":["public_transport"]}]}'),
  ('self_employed_accounts', NULL, '{"scope":"client","all":[{"situation":"work","in":["self_employed"]}]}'),
  ('self_employed_avs_statement', NULL, '{"scope":"client","all":[{"situation":"work","in":["self_employed"]}]}'),
  ('avs_ai_pensions', NULL, '{"scope":"client","all":[{"situation":"work","in":["retired"]}]}'),
  ('pension_fund_annuities', NULL, '{"scope":"client","all":[{"situation":"work","in":["retired"]}]}'),
  ('daily_allowances', NULL, '{"scope":"client","all":[{"situation":"work","in":["benefits"]}]}'),
  ('non_working_avs_contributions', NULL, '{"scope":"client","all":[{"situation":"work","in":["none"]}]}'),
  -- Married: spouse's activity
  ('spouse_salary_certificate', NULL, '{"scope":"spouse","all":[{"dossier":"civilStatus","in":["married"]},{"situation":"work","in":["employed"]}]}'),
  ('spouse_self_employed_accounts', NULL, '{"scope":"spouse","all":[{"dossier":"civilStatus","in":["married"]},{"situation":"work","in":["self_employed"]}]}'),
  ('spouse_pension_statements', NULL, '{"scope":"spouse","all":[{"dossier":"civilStatus","in":["married"]},{"situation":"work","in":["retired"]}]}'),
  ('spouse_non_working_avs_contributions', NULL, '{"scope":"spouse","all":[{"dossier":"civilStatus","in":["married"]},{"situation":"work","in":["none"]}]}'),
  -- Widowed
  ('survivor_pensions', NULL, '{"scope":"dossier","all":[{"dossier":"civilStatus","in":["widowed"]}]}'),
  -- Children
  ('family_allowances', NULL, '{"scope":"dossier","all":[{"anyChild":[]}]}'),
  ('childcare_costs', NULL, '{"scope":"dossier","all":[{"anyChild":[{"person":"ageBelow","value":14,"ifUnknown":true}]}]}'),
  ('child_apprenticeship_salary', NULL, '{"scope":"child","all":[{"person":"school","in":["apprenticeship"]}]}'),
  ('child_proof_of_studies', NULL, '{"scope":"child","all":[{"person":"school","in":["higher"]}]}'),
  ('child_custody_agreement', NULL, '{"scope":"child","all":[{"person":"custody","in":["shared","other"]}]}'),
  -- Separated/divorced, or alimony ticked
  ('alimony_details', NULL, '{"scope":"dossier","any":[{"dossier":"civilStatus","in":["separated"]},{"situation":"finance","in":["alimony"]}]}'),
  -- Always
  ('health_insurance_tax_statement', NULL, '{"scope":"dossier"}'),
  ('bank_statements', NULL, '{"scope":"dossier"}'),
  -- Securities / 3a / LPP buy-in / life insurance / lump sum
  ('securities_tax_statement', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["securities"]}]}'),
  ('pillar3a_certificate', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["pillar3a"]}]}'),
  ('lpp_buyin_certificate', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["lpp_buyin"]}]}'),
  ('life_insurance_surrender_value', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["life_insurance"]}]}'),
  ('lump_sum_certificate', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["lump_sum"]}]}'),
  -- Medical costs
  ('medical_bills', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["medical"]}]}'),
  -- Tenant in canton Vaud only
  ('rental_agreement', 'VD', '{"scope":"dossier","all":[{"situation":"housing","in":["tenant"]}]}'),
  -- Owner
  ('mortgage_statement', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]}]}'),
  ('property_tax_valuation', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]}]}'),
  ('property_maintenance_statements', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]}]}'),
  ('renovation_invoices', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]},{"situation":"housing","in":["renovation"]}]}'),
  ('notarial_deed', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]},{"situation":"housing","in":["bought_sold"]}]}'),
  ('rental_income_and_leases', NULL, '{"scope":"dossier","all":[{"situation":"housing","in":["owner"]},{"situation":"housing","in":["rents_out"]}]}'),
  -- Debts, donations, training, inheritance, lottery, vehicle, abroad
  ('debts_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["debts"]}]}'),
  ('donations_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["donations"]}]}'),
  ('training_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["training"]}]}'),
  ('inheritance_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["inheritance"]}]}'),
  ('lottery_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["lottery"]}]}'),
  ('vehicle_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["vehicle"]}]}'),
  ('abroad_proof', NULL, '{"scope":"dossier","all":[{"situation":"finance","in":["abroad"]}]}')
) AS v("type_code", "canton_code", "condition")
JOIN "document_types" dt ON dt."code" = v."type_code"
LEFT JOIN "cantons" c ON c."code" = v."canton_code";
