CREATE TABLE "store_pages" (
	"slug" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_pages_title_not_blank" CHECK (trim("store_pages"."title") <> ''),
	CONSTRAINT "store_pages_published_not_empty" CHECK (not "store_pages"."published" or trim("store_pages"."body") <> '')
);
--> statement-breakpoint
CREATE TABLE "store_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "featured_position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Keep the order the featured products have today.
UPDATE "products" SET "featured_position" = "o"."place"
FROM (
	SELECT "id", row_number() OVER (ORDER BY "created_at" DESC, "name") - 1 AS "place"
	FROM "products" WHERE "featured"
) AS "o"
WHERE "o"."id" = "products"."id";
--> statement-breakpoint
-- Empty drafts for the pages most stores need. Customers see none of them
-- until the admin writes and publishes them.
INSERT INTO "store_pages" ("slug", "title", "position") VALUES
	('returns', 'سياسة الاسترجاع', 0),
	('terms', 'الشروط والأحكام', 1),
	('privacy', 'سياسة الخصوصية', 2),
	('faq', 'الأسئلة الشائعة', 3);
