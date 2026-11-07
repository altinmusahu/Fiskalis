CREATE TYPE "public"."session_scope" AS ENUM('client', 'staff');--> statement-breakpoint
ALTER TYPE "public"."checklist_item_status" ADD VALUE 'not_needed';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "totp_secret" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "totp_enabled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "totp_last_step" bigint;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD COLUMN "scope" "session_scope" DEFAULT 'client' NOT NULL;--> statement-breakpoint
ALTER TABLE "checklist_items" ADD COLUMN "is_manual" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "access_logs" ADD COLUMN "detail" text;--> statement-breakpoint
ALTER TABLE "access_logs" ADD COLUMN "ip" text;--> statement-breakpoint
CREATE INDEX "access_logs_created_at_idx" ON "access_logs" USING btree ("created_at");--> statement-breakpoint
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
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "access_logs_no_update_delete" BEFORE UPDATE OR DELETE ON "access_logs"
  FOR EACH ROW EXECUTE FUNCTION "access_logs_append_only"();--> statement-breakpoint
CREATE TRIGGER "access_logs_no_truncate" BEFORE TRUNCATE ON "access_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION "access_logs_append_only"();
