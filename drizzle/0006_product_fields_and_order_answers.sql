CREATE TABLE "product_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"options" text[] DEFAULT '{}'::text[] NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_fields_type_known" CHECK ("product_fields"."type" in ('short_text', 'long_text', 'number', 'select')),
	CONSTRAINT "product_fields_label_not_blank" CHECK (trim("product_fields"."label") <> ''),
	CONSTRAINT "product_fields_options_only_for_select" CHECK (("product_fields"."type" = 'select') = (cardinality("product_fields"."options") > 0))
);
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "answers" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "product_fields" ADD CONSTRAINT "product_fields_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_fields_product_id_index" ON "product_fields" USING btree ("product_id");--> statement-breakpoint
-- Keep the old single player ID on the top-up lines, or on every line without one.
UPDATE "order_items" AS "item"
SET "answers" = jsonb_build_array(jsonb_build_object(
	'fieldId', 'player_account_id',
	'label', 'معرّف الحساب في اللعبة',
	'value', "orders"."player_account_id"
))
FROM "orders"
WHERE "orders"."id" = "item"."order_id"
	AND "orders"."player_account_id" <> ''
	AND ("item"."service_type" = 'topup' OR NOT EXISTS (
		SELECT 1 FROM "order_items" AS "other"
		WHERE "other"."order_id" = "item"."order_id" AND "other"."service_type" = 'topup'
	));--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "player_account_id";