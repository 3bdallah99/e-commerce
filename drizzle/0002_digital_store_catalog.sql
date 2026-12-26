ALTER TABLE "products" ADD COLUMN "service_type" text DEFAULT 'game' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "game_title" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "platform" text DEFAULT 'PC / PS5 / Xbox' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "delivery_label" text DEFAULT 'تسليم فوري' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "rental_duration" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "banner_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;