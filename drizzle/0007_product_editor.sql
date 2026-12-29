CREATE TABLE "uploaded_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_type" text NOT NULL,
	"bytes" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_fields" DROP CONSTRAINT "product_fields_type_known";--> statement-breakpoint
ALTER TABLE "product_fields" ADD COLUMN "help_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "extra_images" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "specs" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "warranty" text DEFAULT 'ضمان تفعيل كامل' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "delivery_steps" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "product_fields" ADD CONSTRAINT "product_fields_type_known" CHECK ("product_fields"."type" in ('short_text', 'long_text', 'number', 'select', 'date', 'checkbox'));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_archived_not_active" CHECK ("products"."archived_at" is null or not "products"."active");