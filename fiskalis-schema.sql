-- Fiskalis: full PostgreSQL schema (structure only, no seed data).
-- Consolidated from src/server/db/schema, the triggers in drizzle/0008_admin_panel.sql
-- and the notification tables. For an EMPTY database only.

BEGIN;

CREATE TYPE "public"."checklist_item_status" AS ENUM('missing', 'sent', 'validated', 'redo', 'not_needed');
CREATE TYPE "public"."civil_status" AS ENUM('single', 'married', 'separated', 'widowed', 'cohabiting');
CREATE TYPE "public"."client_type" AS ENUM('new', 'returning');
CREATE TYPE "public"."custody" AS ENUM('me', 'shared', 'other');
CREATE TYPE "public"."dossier_status" AS ENUM('draft', 'submitted', 'in_progress', 'completed', 'cancelled');
CREATE TYPE "public"."lives_alone" AS ENUM('alone', 'couple');
CREATE TYPE "public"."otp_channel" AS ENUM('sms', 'voice', 'email');
CREATE TYPE "public"."payment_method" AS ENUM('card', 'twint', 'invoice');
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'paid', 'failed', 'refunded');
CREATE TYPE "public"."person_relationship" AS ENUM('self', 'spouse', 'registered_partner', 'child', 'other_dependent');
CREATE TYPE "public"."scan_status" AS ENUM('pending', 'clean', 'infected', 'failed');
CREATE TYPE "public"."school" AS ENUM('preschool', 'compulsory', 'apprenticeship', 'higher', 'none');
CREATE TYPE "public"."session_scope" AS ENUM('client', 'staff');
CREATE TYPE "public"."signature_purpose" AS ENUM('mandate', 'tax_return', 'other');
CREATE TYPE "public"."signature_status" AS ENUM('sent', 'signed', 'declined', 'expired');
CREATE TYPE "public"."situation_category" AS ENUM('work', 'commute', 'housing', 'finance');
CREATE TYPE "public"."user_role" AS ENUM('client', 'advisor', 'admin');
CREATE TYPE "public"."notification_delivery_state" AS ENUM('pending', 'awaiting_receipt', 'provider_accepted', 'failed', 'skipped');
CREATE TYPE "public"."notification_kind" AS ENUM('advisor_message', 'dossier_completed');
CREATE TYPE "public"."push_platform" AS ENUM('android', 'ios');
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"key" text NOT NULL,
	"original_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" bigint NOT NULL
);

CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"phone" text,
	"email" text,
	"name" text,
	"role" "user_role" DEFAULT 'client' NOT NULL,
	"language" text DEFAULT 'fr' NOT NULL,
	"email_verified_at" timestamp with time zone,
	"last_login_at" timestamp with time zone,
	"totp_secret" text,
	"totp_enabled_at" timestamp with time zone,
	"totp_last_step" bigint,
	CONSTRAINT "users_phone_e164_ck" CHECK ("users"."phone" ~ '^\+[1-9][0-9]{7,14}$'),
	CONSTRAINT "users_language_ck" CHECK ("users"."language" in ('fr', 'en', 'de', 'it'))
);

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

CREATE TABLE "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"email" text NOT NULL,
	"code_hash" text NOT NULL,
	"channel" "otp_channel" NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"used_at" timestamp with time zone,
	CONSTRAINT "otp_codes_attempts_ck" CHECK ("otp_codes"."attempts" >= 0)
);

CREATE TABLE "user_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"refresh_token_hash" text NOT NULL,
	"scope" "session_scope" DEFAULT 'client' NOT NULL,
	"device_label" text,
	"last_used_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone
);

CREATE TABLE "persons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"relationship" "person_relationship" DEFAULT 'self' NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"date_of_birth" date,
	"school" "school",
	"custody" "custody"
);

CREATE TABLE "cantons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"code" char(2) NOT NULL,
	"name_fr" text NOT NULL,
	"name_en" text NOT NULL
);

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

CREATE TABLE "dossiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"client_id" uuid NOT NULL,
	"advisor_id" uuid,
	"tax_year" integer NOT NULL,
	"canton_id" uuid NOT NULL,
	"client_type" "client_type" NOT NULL,
	"civil_status" "civil_status",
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

CREATE TABLE "checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"document_type_id" uuid NOT NULL,
	"person_id" uuid,
	"status" "checklist_item_status" DEFAULT 'missing' NOT NULL,
	"advisor_note" text,
	"is_manual" boolean DEFAULT false NOT NULL,
	CONSTRAINT "checklist_items_dossier_type_person_uq" UNIQUE NULLS NOT DISTINCT("dossier_id","document_type_id","person_id")
);

CREATE TABLE "document_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"document_type_id" uuid NOT NULL,
	"canton_id" uuid,
	"condition" jsonb NOT NULL
);

CREATE TABLE "document_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"code" text NOT NULL,
	"label_fr" text NOT NULL,
	"label_en" text NOT NULL,
	"label_de" text,
	"label_it" text
);

CREATE TABLE "document_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"document_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"page_no" integer NOT NULL,
	CONSTRAINT "document_pages_page_no_ck" CHECK ("document_pages"."page_no" >= 1)
);

CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"checklist_item_id" uuid NOT NULL,
	"merged_pdf_file_id" uuid,
	"scan_status" "scan_status" DEFAULT 'pending' NOT NULL
);

CREATE TABLE "access_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid,
	"dossier_id" uuid,
	"action" text NOT NULL,
	"detail" text,
	"ip" text
);

CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"sender_id" uuid,
	"body" text NOT NULL,
	"read_at" timestamp with time zone
);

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

CREATE TABLE "notification_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"notification_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"state" "notification_delivery_state" DEFAULT 'pending' NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"send_attempts" integer DEFAULT 0 NOT NULL,
	"ticket_id" text,
	"ticket_created_at" timestamp with time zone,
	"failure_code" text
);

CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"recipient_id" uuid NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"dossier_id" uuid NOT NULL,
	"message_id" uuid,
	"read_at" timestamp with time zone
);

CREATE TABLE "push_devices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"token" text NOT NULL,
	"platform" "push_platform" NOT NULL,
	"disabled_at" timestamp with time zone
);

ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "persons" ADD CONSTRAINT "persons_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_advisor_id_users_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_price_plan_id_price_plans_id_fk" FOREIGN KEY ("price_plan_id") REFERENCES "public"."price_plans"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "situations" ADD CONSTRAINT "situations_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "situations" ADD CONSTRAINT "situations_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_document_type_id_document_types_id_fk" FOREIGN KEY ("document_type_id") REFERENCES "public"."document_types"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "document_rules" ADD CONSTRAINT "document_rules_document_type_id_document_types_id_fk" FOREIGN KEY ("document_type_id") REFERENCES "public"."document_types"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "document_rules" ADD CONSTRAINT "document_rules_canton_id_cantons_id_fk" FOREIGN KEY ("canton_id") REFERENCES "public"."cantons"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "documents" ADD CONSTRAINT "documents_checklist_item_id_checklist_items_id_fk" FOREIGN KEY ("checklist_item_id") REFERENCES "public"."checklist_items"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "documents" ADD CONSTRAINT "documents_merged_pdf_file_id_files_id_fk" FOREIGN KEY ("merged_pdf_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "messages" ADD CONSTRAINT "messages_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "payments" ADD CONSTRAINT "payments_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_unsigned_file_id_files_id_fk" FOREIGN KEY ("unsigned_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_signed_file_id_files_id_fk" FOREIGN KEY ("signed_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_device_id_push_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."push_devices"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_session_id_user_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."user_sessions"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_session_id_user_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."user_sessions"("id") ON DELETE cascade ON UPDATE no action;
CREATE UNIQUE INDEX "files_key_uq" ON "files" USING btree ("key");
CREATE INDEX "files_created_at_idx" ON "files" USING btree ("created_at");
CREATE UNIQUE INDEX "users_phone_uq" ON "users" USING btree ("phone");
CREATE UNIQUE INDEX "users_email_uq" ON "users" USING btree (lower("email"));
CREATE INDEX "consents_user_id_idx" ON "consents" USING btree ("user_id");
CREATE INDEX "otp_codes_email_created_at_idx" ON "otp_codes" USING btree ("email","created_at");
CREATE UNIQUE INDEX "user_sessions_refresh_token_hash_uq" ON "user_sessions" USING btree ("refresh_token_hash");
CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions" USING btree ("user_id");
CREATE INDEX "persons_user_id_idx" ON "persons" USING btree ("user_id");
CREATE UNIQUE INDEX "cantons_code_uq" ON "cantons" USING btree ("code");
CREATE UNIQUE INDEX "price_plans_code_uq" ON "price_plans" USING btree ("code");
CREATE UNIQUE INDEX "dossiers_client_tax_year_uq" ON "dossiers" USING btree ("client_id","tax_year");
CREATE INDEX "dossiers_advisor_id_idx" ON "dossiers" USING btree ("advisor_id");
CREATE INDEX "dossiers_canton_id_idx" ON "dossiers" USING btree ("canton_id");
CREATE INDEX "dossiers_price_plan_id_idx" ON "dossiers" USING btree ("price_plan_id");
CREATE UNIQUE INDEX "situations_dossier_person_category_code_uq" ON "situations" USING btree ("dossier_id","person_id","category","code");
CREATE INDEX "situations_person_id_idx" ON "situations" USING btree ("person_id");
CREATE INDEX "checklist_items_document_type_id_idx" ON "checklist_items" USING btree ("document_type_id");
CREATE INDEX "checklist_items_person_id_idx" ON "checklist_items" USING btree ("person_id");
CREATE INDEX "document_rules_document_type_id_idx" ON "document_rules" USING btree ("document_type_id");
CREATE INDEX "document_rules_canton_id_idx" ON "document_rules" USING btree ("canton_id");
CREATE UNIQUE INDEX "document_types_code_uq" ON "document_types" USING btree ("code");
CREATE UNIQUE INDEX "document_pages_document_page_no_uq" ON "document_pages" USING btree ("document_id","page_no");
CREATE INDEX "document_pages_file_id_idx" ON "document_pages" USING btree ("file_id");
CREATE INDEX "documents_user_id_idx" ON "documents" USING btree ("user_id");
CREATE INDEX "documents_checklist_item_id_idx" ON "documents" USING btree ("checklist_item_id");
CREATE INDEX "documents_merged_pdf_file_id_idx" ON "documents" USING btree ("merged_pdf_file_id");
CREATE INDEX "access_logs_created_at_idx" ON "access_logs" USING btree ("created_at");
CREATE INDEX "access_logs_actor_id_idx" ON "access_logs" USING btree ("actor_id");
CREATE INDEX "access_logs_dossier_id_idx" ON "access_logs" USING btree ("dossier_id");
CREATE INDEX "messages_dossier_id_idx" ON "messages" USING btree ("dossier_id");
CREATE INDEX "messages_sender_id_idx" ON "messages" USING btree ("sender_id");
CREATE INDEX "payments_dossier_id_idx" ON "payments" USING btree ("dossier_id");
CREATE INDEX "signature_requests_dossier_id_idx" ON "signature_requests" USING btree ("dossier_id");
CREATE INDEX "signature_requests_person_id_idx" ON "signature_requests" USING btree ("person_id");
CREATE INDEX "signature_requests_unsigned_file_id_idx" ON "signature_requests" USING btree ("unsigned_file_id");
CREATE INDEX "signature_requests_signed_file_id_idx" ON "signature_requests" USING btree ("signed_file_id");
CREATE UNIQUE INDEX "notification_outbox_event_device_uq" ON "notification_outbox" USING btree ("notification_id","device_id");
CREATE INDEX "notification_outbox_due_idx" ON "notification_outbox" USING btree ("state","available_at","id");
CREATE INDEX "notification_outbox_device_idx" ON "notification_outbox" USING btree ("device_id");
CREATE INDEX "notification_outbox_session_idx" ON "notification_outbox" USING btree ("session_id");
CREATE INDEX "notifications_recipient_feed_idx" ON "notifications" USING btree ("recipient_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);
CREATE INDEX "notifications_dossier_idx" ON "notifications" USING btree ("dossier_id");
CREATE UNIQUE INDEX "notifications_message_uq" ON "notifications" USING btree ("message_id");
CREATE UNIQUE INDEX "push_devices_session_uq" ON "push_devices" USING btree ("session_id");
CREATE UNIQUE INDEX "push_devices_token_uq" ON "push_devices" USING btree ("token");
CREATE INDEX "push_devices_user_idx" ON "push_devices" USING btree ("user_id");

-- The access log is append-only (nLPD audit trail). The only update allowed is
-- the foreign-key "ON DELETE SET NULL" when a user or dossier is deleted.
CREATE FUNCTION "access_logs_append_only"() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.id = OLD.id
     AND NEW.created_at = OLD.created_at
     AND NEW.updated_at = OLD.updated_at
     AND NEW.action = OLD.action
     AND NEW.detail IS NOT DISTINCT FROM OLD.detail
     AND NEW.ip IS NOT DISTINCT FROM OLD.ip
     AND (NEW.actor_id IS NOT DISTINCT FROM OLD.actor_id OR NEW.actor_id IS NULL)
     AND (NEW.dossier_id IS NOT DISTINCT FROM OLD.dossier_id OR NEW.dossier_id IS NULL) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'access_logs is append-only (% not allowed)', TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "access_logs_no_update_delete" BEFORE UPDATE OR DELETE ON "access_logs"
  FOR EACH ROW EXECUTE FUNCTION "access_logs_append_only"();
CREATE TRIGGER "access_logs_no_truncate" BEFORE TRUNCATE ON "access_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION "access_logs_append_only"();

COMMIT;
