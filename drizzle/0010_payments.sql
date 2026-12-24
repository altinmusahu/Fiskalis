CREATE TYPE "public"."cancellation_status" AS ENUM('requested', 'approved', 'declined', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."price_item_kind" AS ENUM('base', 'addon', 'discount', 'adjustment');--> statement-breakpoint
CREATE TYPE "public"."refund_status" AS ENUM('pending', 'succeeded', 'failed');--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE 'cancelled';--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE 'expired';--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE 'partially_refunded';--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE 'disputed';--> statement-breakpoint
ALTER TYPE "public"."payment_status" ADD VALUE 'charged_back';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'payment_due';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'payment_received';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'refund_completed';--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'cancellation_decided';--> statement-breakpoint
CREATE SEQUENCE "public"."payment_receipt_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "dossier_price_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"price_plan_id" uuid,
	"kind" "price_item_kind" NOT NULL,
	"label" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price_chf" numeric(14, 2) NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "dossier_price_items_quantity_ck" CHECK ("dossier_price_items"."quantity" >= 1),
	CONSTRAINT "dossier_price_items_step_ck" CHECK (mod("dossier_price_items"."unit_price_chf", 0.05) = 0),
	CONSTRAINT "dossier_price_items_sign_ck" CHECK (("dossier_price_items"."kind" in ('base', 'addon') and "dossier_price_items"."unit_price_chf" >= 0) or ("dossier_price_items"."kind" = 'discount' and "dossier_price_items"."unit_price_chf" <= 0) or "dossier_price_items"."kind" = 'adjustment')
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"payment_id" uuid,
	"body_sha256" text NOT NULL,
	"provider_transaction_uuid" text,
	"provider_status" text,
	"amount_cents" integer,
	"mode" text,
	"processed_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"payment_id" uuid NOT NULL,
	"amount_chf" numeric(14, 2) NOT NULL,
	"status" "refund_status" DEFAULT 'pending' NOT NULL,
	"reason" text NOT NULL,
	"initiated_by" uuid,
	"provider_reference" text,
	"failure_code" text,
	"completed_at" timestamp with time zone,
	CONSTRAINT "refunds_amount_ck" CHECK ("refunds"."amount_chf" > 0)
);
--> statement-breakpoint
CREATE TABLE "cancellation_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"requested_by" uuid,
	"reason" text,
	"status" "cancellation_status" DEFAULT 'requested' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"decision_note" text
);
--> statement-breakpoint
DROP INDEX "dossiers_client_tax_year_uq";--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "method" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "price_plans" ADD COLUMN "name_de" text;--> statement-breakpoint
ALTER TABLE "price_plans" ADD COLUMN "name_it" text;--> statement-breakpoint
ALTER TABLE "price_plans" ADD COLUMN "kind" "price_item_kind" DEFAULT 'base' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "provider_gateway_id" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "provider_mode" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "checkout_url" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "items_snapshot" jsonb;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "receipt_number" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "failure_code" text;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "email_available_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "email_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "dossier_price_items" ADD CONSTRAINT "dossier_price_items_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_price_items" ADD CONSTRAINT "dossier_price_items_price_plan_id_price_plans_id_fk" FOREIGN KEY ("price_plan_id") REFERENCES "public"."price_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_initiated_by_users_id_fk" FOREIGN KEY ("initiated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cancellation_requests" ADD CONSTRAINT "cancellation_requests_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cancellation_requests" ADD CONSTRAINT "cancellation_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cancellation_requests" ADD CONSTRAINT "cancellation_requests_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dossier_price_items_dossier_id_idx" ON "dossier_price_items" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "dossier_price_items_price_plan_id_idx" ON "dossier_price_items" USING btree ("price_plan_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_events_body_sha256_uq" ON "payment_events" USING btree ("body_sha256");--> statement-breakpoint
CREATE INDEX "payment_events_payment_id_idx" ON "payment_events" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "refunds_payment_id_idx" ON "refunds" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "refunds_initiated_by_idx" ON "refunds" USING btree ("initiated_by");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_one_pending_per_payment_uq" ON "refunds" USING btree ("payment_id") WHERE "refunds"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "cancellation_requests_dossier_id_idx" ON "cancellation_requests" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "cancellation_requests_requested_by_idx" ON "cancellation_requests" USING btree ("requested_by");--> statement-breakpoint
CREATE INDEX "cancellation_requests_decided_by_idx" ON "cancellation_requests" USING btree ("decided_by");--> statement-breakpoint
CREATE UNIQUE INDEX "cancellation_requests_one_open_uq" ON "cancellation_requests" USING btree ("dossier_id") WHERE "cancellation_requests"."status" = 'requested';--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_reference_uq" ON "payments" USING btree ("provider_reference") WHERE "payments"."provider" = 'payrexx';--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_gateway_uq" ON "payments" USING btree ("provider_gateway_id") WHERE "payments"."provider" = 'payrexx';--> statement-breakpoint
CREATE UNIQUE INDEX "payments_receipt_number_uq" ON "payments" USING btree ("receipt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_one_pending_per_dossier_uq" ON "payments" USING btree ("dossier_id") WHERE "payments"."status" = 'pending';--> statement-breakpoint
CREATE UNIQUE INDEX "dossiers_client_tax_year_uq" ON "dossiers" USING btree ("client_id","tax_year") WHERE "dossiers"."status" <> 'cancelled';