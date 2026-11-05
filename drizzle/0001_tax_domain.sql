CREATE TYPE "public"."bank_account_type" AS ENUM('private', 'savings', 'securities', 'pillar_3a', 'other');--> statement-breakpoint
CREATE TYPE "public"."confession" AS ENUM('none', 'roman_catholic', 'protestant', 'christ_catholic', 'other');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('uploaded', 'processing', 'processed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('salary_statement', 'bank_statement', 'tax_statement', 'pillar_3a_certificate', 'pension_fund_certificate', 'insurance_premium', 'mortgage_statement', 'property_invoice', 'receipt', 'other');--> statement-breakpoint
CREATE TYPE "public"."financial_record_category" AS ENUM('income', 'wealth', 'debt', 'deduction');--> statement-breakpoint
CREATE TYPE "public"."financial_record_source" AS ENUM('manual', 'document_extraction', 'import');--> statement-breakpoint
CREATE TYPE "public"."financial_record_type" AS ENUM('salary', 'bonus', 'interest_income', 'dividend_income', 'rental_income', 'imputed_rental_value', 'other_income', 'account_balance', 'securities_value', 'property_tax_value', 'other_wealth', 'mortgage_balance', 'other_debt', 'pillar_3a_contribution', 'pension_fund_buy_in', 'insurance_premium', 'mortgage_interest', 'property_maintenance', 'professional_expenses', 'commuting_costs', 'childcare_costs', 'donation', 'medical_costs', 'other_deduction');--> statement-breakpoint
CREATE TYPE "public"."insurance_pension_type" AS ENUM('pillar_3a', 'pillar_3b', 'pension_fund_buy_in', 'health_insurance', 'life_insurance', 'accident_insurance', 'other');--> statement-breakpoint
CREATE TYPE "public"."marital_status" AS ENUM('single', 'married', 'registered_partnership', 'separated', 'divorced', 'widowed');--> statement-breakpoint
CREATE TYPE "public"."person_relationship" AS ENUM('self', 'spouse', 'registered_partner', 'child', 'other_dependent');--> statement-breakpoint
CREATE TYPE "public"."property_type" AS ENUM('primary_residence', 'secondary_residence', 'rental', 'land', 'other');--> statement-breakpoint
CREATE TYPE "public"."tax_declaration_status" AS ENUM('draft', 'in_review', 'submitted', 'assessed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."tax_rule_type" AS ENUM('deduction_limit', 'allowance', 'rate_table', 'percentage', 'flat_amount', 'other');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"name" text,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"locale" text DEFAULT 'de-CH' NOT NULL,
	"email_verified_at" timestamp with time zone,
	"last_login_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "financial_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"person_id" uuid NOT NULL,
	"year" integer NOT NULL,
	"marital_status" "marital_status" DEFAULT 'single' NOT NULL,
	"confession" "confession" DEFAULT 'none' NOT NULL,
	"number_of_dependents" integer DEFAULT 0 NOT NULL,
	"is_withholding_taxed" boolean DEFAULT false NOT NULL,
	"notes" text,
	CONSTRAINT "financial_profiles_dependents_ck" CHECK ("financial_profiles"."number_of_dependents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "persons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"relationship" "person_relationship" DEFAULT 'self' NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"date_of_birth" date,
	"ahv_number" text,
	"nationality" char(2)
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"type" "document_type" DEFAULT 'other' NOT NULL,
	"status" "document_status" DEFAULT 'uploaded' NOT NULL,
	"title" text,
	"document_date" date,
	"extracted_data" jsonb
);
--> statement-breakpoint
CREATE TABLE "bank_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"person_id" uuid NOT NULL,
	"type" "bank_account_type" DEFAULT 'private' NOT NULL,
	"bank_name" text NOT NULL,
	"iban" text,
	"currency" char(3) DEFAULT 'CHF' NOT NULL,
	"opened_at" date,
	"closed_at" date,
	CONSTRAINT "bank_accounts_dates_ck" CHECK ("bank_accounts"."closed_at" is null or "bank_accounts"."opened_at" is null or "bank_accounts"."closed_at" >= "bank_accounts"."opened_at")
);
--> statement-breakpoint
CREATE TABLE "employments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"person_id" uuid NOT NULL,
	"employer_name" text NOT NULL,
	"position" text,
	"workload_percent" numeric(5, 2),
	"is_main_employment" boolean DEFAULT true NOT NULL,
	"start_date" date,
	"end_date" date,
	CONSTRAINT "employments_dates_ck" CHECK ("employments"."end_date" is null or "employments"."start_date" is null or "employments"."end_date" >= "employments"."start_date"),
	CONSTRAINT "employments_workload_ck" CHECK ("employments"."workload_percent" is null or ("employments"."workload_percent" > 0 and "employments"."workload_percent" <= 100))
);
--> statement-breakpoint
CREATE TABLE "insurance_and_pensions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"person_id" uuid NOT NULL,
	"type" "insurance_pension_type" NOT NULL,
	"provider" text NOT NULL,
	"policy_number" text,
	"start_date" date,
	"end_date" date,
	CONSTRAINT "insurance_and_pensions_dates_ck" CHECK ("insurance_and_pensions"."end_date" is null or "insurance_and_pensions"."start_date" is null or "insurance_and_pensions"."end_date" >= "insurance_and_pensions"."start_date")
);
--> statement-breakpoint
CREATE TABLE "mortgages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"property_id" uuid NOT NULL,
	"lender" text NOT NULL,
	"contract_number" text,
	"principal" numeric(14, 2),
	"interest_rate" numeric(6, 4),
	"currency" char(3) DEFAULT 'CHF' NOT NULL,
	"start_date" date,
	"end_date" date,
	CONSTRAINT "mortgages_dates_ck" CHECK ("mortgages"."end_date" is null or "mortgages"."start_date" is null or "mortgages"."end_date" >= "mortgages"."start_date")
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"person_id" uuid NOT NULL,
	"type" "property_type" NOT NULL,
	"street" text,
	"postal_code" text,
	"city" text,
	"canton_code" char(2),
	"country_code" char(2) DEFAULT 'CH' NOT NULL,
	"ownership_share" numeric(5, 2) DEFAULT '100' NOT NULL,
	"acquisition_date" date,
	"acquisition_price" numeric(14, 2),
	CONSTRAINT "properties_ownership_share_ck" CHECK ("properties"."ownership_share" > 0 and "properties"."ownership_share" <= 100)
);
--> statement-breakpoint
CREATE TABLE "cantons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"code" char(2) NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "municipalities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"canton_id" uuid NOT NULL,
	"bfs_number" integer NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"canton_id" uuid NOT NULL,
	"tax_year_id" uuid NOT NULL,
	"key" text NOT NULL,
	"type" "tax_rule_type" NOT NULL,
	"value" jsonb NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "tax_years" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"year" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"is_open" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"tax_year_id" uuid NOT NULL,
	"insurance_id" uuid,
	"bank_account_id" uuid,
	"mortgage_id" uuid,
	"employment_id" uuid,
	"property_id" uuid,
	"document_id" uuid,
	"category" "financial_record_category" NOT NULL,
	"type" "financial_record_type" NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"currency" char(3) DEFAULT 'CHF' NOT NULL,
	"amount_chf" numeric(14, 2),
	"record_date" date,
	"period_start" date,
	"period_end" date,
	"description" text,
	"source" "financial_record_source" DEFAULT 'manual' NOT NULL,
	CONSTRAINT "financial_records_single_source_ck" CHECK (num_nonnulls("financial_records"."insurance_id", "financial_records"."bank_account_id", "financial_records"."mortgage_id", "financial_records"."employment_id", "financial_records"."property_id") <= 1),
	CONSTRAINT "financial_records_period_ck" CHECK ("financial_records"."period_end" is null or "financial_records"."period_start" is null or "financial_records"."period_end" >= "financial_records"."period_start")
);
--> statement-breakpoint
CREATE TABLE "declaration_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"declaration_id" uuid NOT NULL,
	"financial_record_id" uuid NOT NULL,
	"form_code" text NOT NULL,
	"label" text,
	"amount" numeric(14, 2) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_declarations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"tax_year_id" uuid NOT NULL,
	"canton_id" uuid NOT NULL,
	"status" "tax_declaration_status" DEFAULT 'draft' NOT NULL,
	"taxable_income" numeric(14, 2),
	"taxable_wealth" numeric(14, 2),
	"estimated_tax" numeric(14, 2),
	"submitted_at" timestamp with time zone,
	"external_reference" text,
	"notes" text
);
--> statement-breakpoint
ALTER TABLE "financial_profiles" ADD CONSTRAINT "financial_profiles_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persons" ADD CONSTRAINT "persons_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employments" ADD CONSTRAINT "employments_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insurance_and_pensions" ADD CONSTRAINT "insurance_and_pensions_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortgages" ADD CONSTRAINT "mortgages_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "municipalities" ADD CONSTRAINT "municipalities_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_rules" ADD CONSTRAINT "tax_rules_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_rules" ADD CONSTRAINT "tax_rules_tax_year_id_tax_years_id_fk" FOREIGN KEY ("tax_year_id") REFERENCES "public"."tax_years"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_tax_year_id_tax_years_id_fk" FOREIGN KEY ("tax_year_id") REFERENCES "public"."tax_years"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_insurance_id_insurance_and_pensions_id_fk" FOREIGN KEY ("insurance_id") REFERENCES "public"."insurance_and_pensions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_bank_account_id_bank_accounts_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."bank_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_mortgage_id_mortgages_id_fk" FOREIGN KEY ("mortgage_id") REFERENCES "public"."mortgages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_employment_id_employments_id_fk" FOREIGN KEY ("employment_id") REFERENCES "public"."employments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_records" ADD CONSTRAINT "financial_records_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "declaration_lines" ADD CONSTRAINT "declaration_lines_declaration_id_tax_declarations_id_fk" FOREIGN KEY ("declaration_id") REFERENCES "public"."tax_declarations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "declaration_lines" ADD CONSTRAINT "declaration_lines_financial_record_id_financial_records_id_fk" FOREIGN KEY ("financial_record_id") REFERENCES "public"."financial_records"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_declarations" ADD CONSTRAINT "tax_declarations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_declarations" ADD CONSTRAINT "tax_declarations_tax_year_id_tax_years_id_fk" FOREIGN KEY ("tax_year_id") REFERENCES "public"."tax_years"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_declarations" ADD CONSTRAINT "tax_declarations_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uq" ON "users" USING btree (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "financial_profiles_person_year_uq" ON "financial_profiles" USING btree ("person_id","year");--> statement-breakpoint
CREATE INDEX "persons_user_id_idx" ON "persons" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "persons_ahv_number_uq" ON "persons" USING btree ("ahv_number");--> statement-breakpoint
CREATE INDEX "documents_user_id_idx" ON "documents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "documents_file_id_idx" ON "documents" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "bank_accounts_person_id_idx" ON "bank_accounts" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "employments_person_id_idx" ON "employments" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "insurance_and_pensions_person_id_idx" ON "insurance_and_pensions" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "mortgages_property_id_idx" ON "mortgages" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "properties_person_id_idx" ON "properties" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cantons_code_uq" ON "cantons" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "municipalities_bfs_number_uq" ON "municipalities" USING btree ("bfs_number");--> statement-breakpoint
CREATE INDEX "municipalities_canton_id_idx" ON "municipalities" USING btree ("canton_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_rules_canton_year_key_uq" ON "tax_rules" USING btree ("canton_id","tax_year_id","key");--> statement-breakpoint
CREATE INDEX "tax_rules_tax_year_id_idx" ON "tax_rules" USING btree ("tax_year_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_years_year_uq" ON "tax_years" USING btree ("year");--> statement-breakpoint
CREATE INDEX "financial_records_tax_year_id_idx" ON "financial_records" USING btree ("tax_year_id");--> statement-breakpoint
CREATE INDEX "financial_records_insurance_id_idx" ON "financial_records" USING btree ("insurance_id");--> statement-breakpoint
CREATE INDEX "financial_records_bank_account_id_idx" ON "financial_records" USING btree ("bank_account_id");--> statement-breakpoint
CREATE INDEX "financial_records_mortgage_id_idx" ON "financial_records" USING btree ("mortgage_id");--> statement-breakpoint
CREATE INDEX "financial_records_employment_id_idx" ON "financial_records" USING btree ("employment_id");--> statement-breakpoint
CREATE INDEX "financial_records_property_id_idx" ON "financial_records" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "financial_records_document_id_idx" ON "financial_records" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "declaration_lines_declaration_id_idx" ON "declaration_lines" USING btree ("declaration_id");--> statement-breakpoint
CREATE INDEX "declaration_lines_financial_record_id_idx" ON "declaration_lines" USING btree ("financial_record_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_declarations_user_year_canton_uq" ON "tax_declarations" USING btree ("user_id","tax_year_id","canton_id");--> statement-breakpoint
CREATE INDEX "tax_declarations_tax_year_id_idx" ON "tax_declarations" USING btree ("tax_year_id");--> statement-breakpoint
CREATE INDEX "tax_declarations_canton_id_idx" ON "tax_declarations" USING btree ("canton_id");