-- Fiskalis no longer prepares tax returns: the database now only handles login,
-- the client's yearly dossier, the document checklist, uploads, messages,
-- payments and signatures.
--
-- Hand-written (drizzle-kit can't resolve the renames without interactive
-- prompts). The resulting schema matches meta/0003_snapshot.json.

-- 0. Safety net: refuse to run if this would destroy or break existing data.
DO $$
DECLARE
  t text;
  n bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'declaration_lines', 'tax_declarations', 'financial_records', 'tax_rules',
    'municipalities', 'tax_years', 'mortgages', 'properties', 'bank_accounts',
    'employments', 'insurance_and_pensions', 'financial_profiles',
    'users', 'persons', 'documents'
  ] LOOP
    EXECUTE format('SELECT count(*) FROM %I', t) INTO n;
    IF n > 0 THEN
      RAISE EXCEPTION 'Migration 0003 aborted: table "%" contains % row(s). Back up and migrate this data by hand first.', t, n;
    END IF;
  END LOOP;
END $$;
--> statement-breakpoint

-- 1. Drop the tax-preparation tables (dependents first; no CASCADE on purpose).
DROP TABLE "declaration_lines";--> statement-breakpoint
DROP TABLE "tax_declarations";--> statement-breakpoint
DROP TABLE "financial_records";--> statement-breakpoint
DROP TABLE "tax_rules";--> statement-breakpoint
DROP TABLE "municipalities";--> statement-breakpoint
DROP TABLE "tax_years";--> statement-breakpoint
DROP TABLE "mortgages";--> statement-breakpoint
DROP TABLE "properties";--> statement-breakpoint
DROP TABLE "bank_accounts";--> statement-breakpoint
DROP TABLE "employments";--> statement-breakpoint
DROP TABLE "insurance_and_pensions";--> statement-breakpoint
DROP TABLE "financial_profiles";--> statement-breakpoint

-- 2. documents: drop the old metadata columns (frees the document_* enums).
ALTER TABLE "documents" DROP COLUMN "type";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "title";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "document_date";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "extracted_data";--> statement-breakpoint

-- 3. Drop enums nothing uses any more.
DROP TYPE "public"."bank_account_type";--> statement-breakpoint
DROP TYPE "public"."confession";--> statement-breakpoint
DROP TYPE "public"."document_status";--> statement-breakpoint
DROP TYPE "public"."document_type";--> statement-breakpoint
DROP TYPE "public"."financial_record_category";--> statement-breakpoint
DROP TYPE "public"."financial_record_source";--> statement-breakpoint
DROP TYPE "public"."financial_record_type";--> statement-breakpoint
DROP TYPE "public"."insurance_pension_type";--> statement-breakpoint
DROP TYPE "public"."marital_status";--> statement-breakpoint
DROP TYPE "public"."property_type";--> statement-breakpoint
DROP TYPE "public"."tax_declaration_status";--> statement-breakpoint
DROP TYPE "public"."tax_rule_type";--> statement-breakpoint

-- 4. users: phone login, no password, roles client/advisor/admin, language.
ALTER TABLE "users" DROP COLUMN "password_hash";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" text NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "locale";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "language" text DEFAULT 'fr' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;--> statement-breakpoint
ALTER TYPE "public"."user_role" RENAME VALUE 'user' TO 'client';--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'advisor' BEFORE 'admin';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'client';--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_phone_e164_ck" CHECK ("users"."phone" ~ '^\+[1-9][0-9]{7,14}$');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_language_ck" CHECK ("users"."language" in ('fr', 'en', 'de'));--> statement-breakpoint
CREATE UNIQUE INDEX "users_phone_uq" ON "users" USING btree ("phone");--> statement-breakpoint

-- 5. persons: no AVS number, no nationality; school and custody for children.
DROP INDEX "persons_ahv_number_uq";--> statement-breakpoint
ALTER TABLE "persons" DROP COLUMN "ahv_number";--> statement-breakpoint
ALTER TABLE "persons" DROP COLUMN "nationality";--> statement-breakpoint
CREATE TYPE "public"."school" AS ENUM('preschool', 'compulsory', 'apprenticeship', 'higher', 'none');--> statement-breakpoint
CREATE TYPE "public"."custody" AS ENUM('me', 'shared', 'other');--> statement-breakpoint
ALTER TABLE "persons" ADD COLUMN "school" "school";--> statement-breakpoint
ALTER TABLE "persons" ADD COLUMN "custody" "custody";--> statement-breakpoint

-- 6. cantons: name → name_fr + name_en, reseeded (rows keep their ids).
ALTER TABLE "cantons" ADD COLUMN "name_fr" text;--> statement-breakpoint
ALTER TABLE "cantons" ADD COLUMN "name_en" text;--> statement-breakpoint
ALTER TABLE "cantons" DROP COLUMN "name";--> statement-breakpoint
INSERT INTO "cantons" ("code", "name_fr", "name_en") VALUES
  ('AG', 'Argovie', 'Aargau'),
  ('AI', 'Appenzell Rhodes-Intérieures', 'Appenzell Innerrhoden'),
  ('AR', 'Appenzell Rhodes-Extérieures', 'Appenzell Ausserrhoden'),
  ('BE', 'Berne', 'Bern'),
  ('BL', 'Bâle-Campagne', 'Basel-Landschaft'),
  ('BS', 'Bâle-Ville', 'Basel-Stadt'),
  ('FR', 'Fribourg', 'Fribourg'),
  ('GE', 'Genève', 'Geneva'),
  ('GL', 'Glaris', 'Glarus'),
  ('GR', 'Grisons', 'Graubünden'),
  ('JU', 'Jura', 'Jura'),
  ('LU', 'Lucerne', 'Lucerne'),
  ('NE', 'Neuchâtel', 'Neuchâtel'),
  ('NW', 'Nidwald', 'Nidwalden'),
  ('OW', 'Obwald', 'Obwalden'),
  ('SG', 'Saint-Gall', 'St. Gallen'),
  ('SH', 'Schaffhouse', 'Schaffhausen'),
  ('SO', 'Soleure', 'Solothurn'),
  ('SZ', 'Schwytz', 'Schwyz'),
  ('TG', 'Thurgovie', 'Thurgau'),
  ('TI', 'Tessin', 'Ticino'),
  ('UR', 'Uri', 'Uri'),
  ('VD', 'Vaud', 'Vaud'),
  ('VS', 'Valais', 'Valais'),
  ('ZG', 'Zoug', 'Zug'),
  ('ZH', 'Zurich', 'Zurich')
ON CONFLICT ("code") DO UPDATE SET "name_fr" = EXCLUDED."name_fr", "name_en" = EXCLUDED."name_en";--> statement-breakpoint
ALTER TABLE "cantons" ALTER COLUMN "name_fr" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "cantons" ALTER COLUMN "name_en" SET NOT NULL;--> statement-breakpoint

-- 7. New enums.
CREATE TYPE "public"."checklist_item_status" AS ENUM('missing', 'sent', 'validated', 'redo');--> statement-breakpoint
CREATE TYPE "public"."civil_status" AS ENUM('single', 'married', 'separated', 'widowed', 'cohabiting');--> statement-breakpoint
CREATE TYPE "public"."client_type" AS ENUM('new', 'returning');--> statement-breakpoint
CREATE TYPE "public"."dossier_status" AS ENUM('draft', 'submitted', 'in_progress', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."lives_alone" AS ENUM('alone', 'couple');--> statement-breakpoint
CREATE TYPE "public"."otp_channel" AS ENUM('sms', 'voice');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('card', 'twint', 'invoice');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'paid', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."scan_status" AS ENUM('pending', 'clean', 'infected', 'failed');--> statement-breakpoint
CREATE TYPE "public"."signature_purpose" AS ENUM('mandate', 'tax_return', 'other');--> statement-breakpoint
CREATE TYPE "public"."signature_status" AS ENUM('sent', 'signed', 'declined', 'expired');--> statement-breakpoint
CREATE TYPE "public"."situation_category" AS ENUM('work', 'commute', 'housing', 'finance');--> statement-breakpoint

-- 8. New tables.
CREATE TABLE "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"phone" text NOT NULL,
	"code_hash" text NOT NULL,
	"channel" "otp_channel" NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"used_at" timestamp with time zone,
	CONSTRAINT "otp_codes_phone_e164_ck" CHECK ("otp_codes"."phone" ~ '^\+[1-9][0-9]{7,14}$'),
	CONSTRAINT "otp_codes_attempts_ck" CHECK ("otp_codes"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "user_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"refresh_token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"consent_type" text NOT NULL,
	"policy_version" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"withdrawn_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "price_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"code" text NOT NULL,
	"name_fr" text NOT NULL,
	"name_en" text NOT NULL,
	"price_chf" numeric(14, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"client_id" uuid NOT NULL,
	"advisor_id" uuid,
	"tax_year" integer NOT NULL,
	"canton_id" uuid NOT NULL,
	"client_type" "client_type" NOT NULL,
	"civil_status" "civil_status" NOT NULL,
	"lives_alone" "lives_alone",
	"street" text,
	"zip" text,
	"town" text,
	"moved_during_year" boolean DEFAULT false NOT NULL,
	"status" "dossier_status" DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"price_plan_id" uuid,
	"agreed_price_chf" numeric(14, 2),
	CONSTRAINT "dossiers_zip_ck" CHECK ("dossiers"."zip" is null or "dossiers"."zip" ~ '^[0-9]{4}$')
);
--> statement-breakpoint
CREATE TABLE "situations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"category" "situation_category" NOT NULL,
	"code" text NOT NULL,
	CONSTRAINT "situations_work_code_ck" CHECK ("situations"."category" <> 'work' or "situations"."code" in ('employed', 'self_employed', 'retired', 'benefits', 'none')),
	CONSTRAINT "situations_commute_code_ck" CHECK ("situations"."category" <> 'commute' or "situations"."code" in ('public_transport', 'car', 'walk_bike')),
	CONSTRAINT "situations_housing_code_ck" CHECK ("situations"."category" <> 'housing' or "situations"."code" in ('tenant', 'owner', 'rents_out', 'renovation', 'bought_sold')),
	CONSTRAINT "situations_finance_code_ck" CHECK ("situations"."category" <> 'finance' or "situations"."code" in ('securities', 'pillar3a', 'lpp_buyin', 'life_insurance', 'lump_sum', 'debts', 'alimony', 'medical', 'donations', 'training', 'inheritance', 'lottery', 'vehicle', 'abroad'))
);
--> statement-breakpoint
CREATE TABLE "document_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"code" text NOT NULL,
	"label_fr" text NOT NULL,
	"label_en" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"document_type_id" uuid NOT NULL,
	"canton_id" uuid,
	"condition" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"document_type_id" uuid NOT NULL,
	"person_id" uuid,
	"status" "checklist_item_status" DEFAULT 'missing' NOT NULL,
	"advisor_note" text,
	CONSTRAINT "checklist_items_dossier_type_person_uq" UNIQUE NULLS NOT DISTINCT("dossier_id","document_type_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "document_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"document_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"page_no" integer NOT NULL,
	CONSTRAINT "document_pages_page_no_ck" CHECK ("document_pages"."page_no" >= 1)
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"sender_id" uuid,
	"body" text NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "access_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid,
	"dossier_id" uuid,
	"action" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"amount_chf" numeric(14, 2) NOT NULL,
	"method" "payment_method" NOT NULL,
	"provider" text,
	"provider_reference" text,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"paid_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "signature_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"purpose" "signature_purpose" NOT NULL,
	"provider" text,
	"provider_reference" text,
	"unsigned_file_id" uuid,
	"signed_file_id" uuid,
	"status" "signature_status" DEFAULT 'sent' NOT NULL,
	"signed_at" timestamp with time zone
);
--> statement-breakpoint

-- 9. documents: one scanned document per checklist item, pages merged into one PDF.
ALTER TABLE "documents" DROP CONSTRAINT "documents_file_id_files_id_fk";--> statement-breakpoint
DROP INDEX "documents_file_id_idx";--> statement-breakpoint
ALTER TABLE "documents" RENAME COLUMN "file_id" TO "merged_pdf_file_id";--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "merged_pdf_file_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "checklist_item_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "scan_status" "scan_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint

-- 10. Foreign keys.
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_advisor_id_users_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_price_plan_id_price_plans_id_fk" FOREIGN KEY ("price_plan_id") REFERENCES "public"."price_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "situations" ADD CONSTRAINT "situations_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "situations" ADD CONSTRAINT "situations_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_rules" ADD CONSTRAINT "document_rules_document_type_id_document_types_id_fk" FOREIGN KEY ("document_type_id") REFERENCES "public"."document_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_rules" ADD CONSTRAINT "document_rules_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_document_type_id_document_types_id_fk" FOREIGN KEY ("document_type_id") REFERENCES "public"."document_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_checklist_item_id_checklist_items_id_fk" FOREIGN KEY ("checklist_item_id") REFERENCES "public"."checklist_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_merged_pdf_file_id_files_id_fk" FOREIGN KEY ("merged_pdf_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_unsigned_file_id_files_id_fk" FOREIGN KEY ("unsigned_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_signed_file_id_files_id_fk" FOREIGN KEY ("signed_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint

-- 11. Indexes (every FK column; composite uniques cover their leading column).
CREATE INDEX "otp_codes_phone_created_at_idx" ON "otp_codes" USING btree ("phone","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_sessions_refresh_token_hash_uq" ON "user_sessions" USING btree ("refresh_token_hash");--> statement-breakpoint
CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "consents_user_id_idx" ON "consents" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "price_plans_code_uq" ON "price_plans" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "dossiers_client_tax_year_uq" ON "dossiers" USING btree ("client_id","tax_year");--> statement-breakpoint
CREATE INDEX "dossiers_advisor_id_idx" ON "dossiers" USING btree ("advisor_id");--> statement-breakpoint
CREATE INDEX "dossiers_canton_id_idx" ON "dossiers" USING btree ("canton_id");--> statement-breakpoint
CREATE INDEX "dossiers_price_plan_id_idx" ON "dossiers" USING btree ("price_plan_id");--> statement-breakpoint
CREATE UNIQUE INDEX "situations_dossier_person_category_code_uq" ON "situations" USING btree ("dossier_id","person_id","category","code");--> statement-breakpoint
CREATE INDEX "situations_person_id_idx" ON "situations" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_types_code_uq" ON "document_types" USING btree ("code");--> statement-breakpoint
CREATE INDEX "document_rules_document_type_id_idx" ON "document_rules" USING btree ("document_type_id");--> statement-breakpoint
CREATE INDEX "document_rules_canton_id_idx" ON "document_rules" USING btree ("canton_id");--> statement-breakpoint
CREATE INDEX "checklist_items_document_type_id_idx" ON "checklist_items" USING btree ("document_type_id");--> statement-breakpoint
CREATE INDEX "checklist_items_person_id_idx" ON "checklist_items" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "documents_checklist_item_id_idx" ON "documents" USING btree ("checklist_item_id");--> statement-breakpoint
CREATE INDEX "documents_merged_pdf_file_id_idx" ON "documents" USING btree ("merged_pdf_file_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_pages_document_page_no_uq" ON "document_pages" USING btree ("document_id","page_no");--> statement-breakpoint
CREATE INDEX "document_pages_file_id_idx" ON "document_pages" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "messages_dossier_id_idx" ON "messages" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "messages_sender_id_idx" ON "messages" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "access_logs_actor_id_idx" ON "access_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "access_logs_dossier_id_idx" ON "access_logs" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "payments_dossier_id_idx" ON "payments" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "signature_requests_dossier_id_idx" ON "signature_requests" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "signature_requests_person_id_idx" ON "signature_requests" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "signature_requests_unsigned_file_id_idx" ON "signature_requests" USING btree ("unsigned_file_id");--> statement-breakpoint
CREATE INDEX "signature_requests_signed_file_id_idx" ON "signature_requests" USING btree ("signed_file_id");
