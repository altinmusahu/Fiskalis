-- Login moves from SMS to e-mail codes. Old SMS codes expire within 10 minutes
-- anyway; clear them so email can become NOT NULL.
DELETE FROM "otp_codes";--> statement-breakpoint
ALTER TABLE "otp_codes" DROP CONSTRAINT "otp_codes_phone_e164_ck";--> statement-breakpoint
DROP INDEX "otp_codes_phone_created_at_idx";--> statement-breakpoint
ALTER TABLE "otp_codes" ALTER COLUMN "email" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "otp_codes_email_created_at_idx" ON "otp_codes" USING btree ("email","created_at");--> statement-breakpoint
ALTER TABLE "otp_codes" DROP COLUMN "phone";