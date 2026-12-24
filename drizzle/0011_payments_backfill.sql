-- Existing agreed prices become one line, so that lines always add up to the total.
-- Prices that aren't a multiple of CHF 0.05 are skipped and must be corrected in the
-- admin panel. To list them:
--   SELECT id, tax_year, agreed_price_chf FROM dossiers WHERE mod(agreed_price_chf, 0.05) <> 0;
INSERT INTO "dossier_price_items" ("dossier_id", "price_plan_id", "kind", "label", "unit_price_chf")
SELECT d."id", d."price_plan_id", 'base', 'Tax return ' || d."tax_year", d."agreed_price_chf"
FROM "dossiers" d
WHERE d."agreed_price_chf" >= 0
  AND mod(d."agreed_price_chf", 0.05) = 0
  AND NOT EXISTS (SELECT 1 FROM "dossier_price_items" i WHERE i."dossier_id" = d."id");--> statement-breakpoint
-- Payments already marked as refunded get a matching refund, so refund totals are right.
INSERT INTO "refunds" ("payment_id", "amount_chf", "status", "reason", "completed_at")
SELECT p."id", p."amount_chf", 'succeeded', 'Refunded before refunds were tracked', p."updated_at"
FROM "payments" p
WHERE p."status" = 'refunded'
  AND p."amount_chf" > 0
  AND NOT EXISTS (SELECT 1 FROM "refunds" r WHERE r."payment_id" = p."id");
-- price_plans.kind needs no backfill: until now a plan was always a fixed base price,
-- which is the column default. German and Italian names are edited in the admin panel.
