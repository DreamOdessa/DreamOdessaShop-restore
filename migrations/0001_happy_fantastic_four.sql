CREATE TABLE "telegram_verifications" (
	"id" varchar PRIMARY KEY NOT NULL,
	"phone" varchar NOT NULL,
	"code" varchar NOT NULL,
	"telegram_id" varchar,
	"verified" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "base_price_for" varchar(20) DEFAULT '100g';--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "image_url2" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "telegram_id" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "telegram_username" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_telegram_id_unique" UNIQUE("telegram_id");