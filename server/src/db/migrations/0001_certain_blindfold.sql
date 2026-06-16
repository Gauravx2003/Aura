CREATE TYPE "public"."important_day_label" AS ENUM('birthday', 'anniversary', 'family', 'relationship', 'friendship', 'work', 'health', 'travel', 'achievement', 'memorial', 'custom');--> statement-breakpoint
CREATE TYPE "public"."reminder_offset" AS ENUM('on_day', 'one_day', 'three_days', 'one_week', 'two_weeks', 'one_month');--> statement-breakpoint
CREATE TABLE "important_day_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"important_day_id" uuid NOT NULL,
	"cloudinary_public_id" varchar(255) NOT NULL,
	"file_url" text NOT NULL,
	"thumbnail_url" text,
	"caption" varchar(255),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "important_day_reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"important_day_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"offset_type" "reminder_offset" NOT NULL,
	"reminder_date" date NOT NULL,
	"is_sent" boolean DEFAULT false NOT NULL,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_reminder_offset" UNIQUE("important_day_id","offset_type")
);
--> statement-breakpoint
ALTER TABLE "important_days" DROP CONSTRAINT "uq_important_per_log";--> statement-breakpoint
ALTER TABLE "important_days" DROP CONSTRAINT "important_days_log_id_daily_logs_id_fk";
--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "label_category" "important_day_label" DEFAULT 'custom' NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "custom_label" varchar(100);--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "title" varchar(150) NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "event_date" date NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "is_recurring" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "important_days" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "important_day_attachments" ADD CONSTRAINT "important_day_attachments_important_day_id_important_days_id_fk" FOREIGN KEY ("important_day_id") REFERENCES "public"."important_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "important_day_reminders" ADD CONSTRAINT "important_day_reminders_important_day_id_important_days_id_fk" FOREIGN KEY ("important_day_id") REFERENCES "public"."important_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "important_day_reminders" ADD CONSTRAINT "important_day_reminders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_imp_day_attachments" ON "important_day_attachments" USING btree ("important_day_id");--> statement-breakpoint
CREATE INDEX "idx_reminders_due" ON "important_day_reminders" USING btree ("reminder_date","is_sent");--> statement-breakpoint
CREATE INDEX "idx_reminders_user" ON "important_day_reminders" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "important_days" ADD CONSTRAINT "important_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_important_days_user" ON "important_days" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_important_days_date" ON "important_days" USING btree ("user_id","event_date");--> statement-breakpoint
CREATE INDEX "idx_important_days_active" ON "important_days" USING btree ("user_id") WHERE "important_days"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "important_days" DROP COLUMN "log_id";--> statement-breakpoint
ALTER TABLE "important_days" DROP COLUMN "label";