-- The notification tables were first created by hand (scripts/sql/fiskalis-notifications.sql).
-- From here on Drizzle manages them: created if missing, left untouched if the
-- manual script was already run.
DO $$
BEGIN
  IF to_regclass('public.notifications') IS NULL THEN
    CREATE TYPE "public"."notification_delivery_state" AS ENUM('pending', 'awaiting_receipt', 'provider_accepted', 'failed', 'skipped');
    CREATE TYPE "public"."notification_kind" AS ENUM('advisor_message', 'dossier_completed');
    CREATE TYPE "public"."push_platform" AS ENUM('android', 'ios');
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

    ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_device_id_push_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."push_devices"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_session_id_user_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."user_sessions"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_session_id_user_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."user_sessions"("id") ON DELETE cascade ON UPDATE no action;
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
  END IF;
END
$$;
