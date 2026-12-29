CREATE TABLE "delivery_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"body" text NOT NULL,
	"category_slug" text,
	"fulfillment_status" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_messages_name_not_blank" CHECK (trim("delivery_messages"."name") <> ''),
	CONSTRAINT "delivery_messages_body_not_blank" CHECK (trim("delivery_messages"."body") <> ''),
	CONSTRAINT "delivery_messages_status_known" CHECK ("delivery_messages"."fulfillment_status" in ('fulfilled', 'processing', 'issue'))
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "answers" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_method" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_reference" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_confirmed_by" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "delivery_messages" ADD CONSTRAINT "delivery_messages_category_slug_categories_slug_fk" FOREIGN KEY ("category_slug") REFERENCES "public"."categories"("slug") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_transfer_confirmed" CHECK ("orders"."payment_method" is distinct from 'transfer' or ("orders"."status" = 'paid' and trim("orders"."payment_reference") <> '' and "orders"."payment_confirmed_by" is not null and "orders"."paid_at" is not null));--> statement-breakpoint
-- A few messages to start from. A category the admin deleted has none.
INSERT INTO "delivery_messages" ("name", "body", "category_slug", "fulfillment_status", "position")
SELECT "name", "body", "category", 'fulfilled', "position"
FROM (VALUES
	('تم الشحن', E'مرحباً {اسم العميل}،\nتم تنفيذ طلبك: {اسم المنتج}.\n{بيانات العميل}\nإذا لم يظهر الرصيد، فأغلق اللعبة وافتحها من جديد.', 'topup', 0),
	('كود التفعيل', E'مرحباً {اسم العميل}،\nهذا كود {اسم المنتج}.\nالكود: {الكود}\nلا تشارك الكود مع أي شخص.', 'game', 1),
	('كود الاشتراك أو البطاقة', E'مرحباً {اسم العميل}،\nهذا كود {اسم المنتج}.\nالكود: {الكود}\nلا تشارك الكود مع أي شخص.', 'subscription', 2),
	('بيانات الحساب المؤجَّر', E'مرحباً {اسم العميل}،\nهذه بيانات {اسم المنتج}.\nالبريد: {بريد الحساب}\nكلمة المرور: {كلمة المرور}\nلا تغيّر بيانات الحساب. موعد انتهاء الإيجار مكتوب أسفل هذه الرسالة.', 'rental', 3)
) AS "ready" ("name", "body", "category", "position")
WHERE EXISTS (SELECT 1 FROM "categories" WHERE "slug" = "ready"."category");
--> statement-breakpoint
INSERT INTO "delivery_messages" ("name", "body", "fulfillment_status", "position") VALUES
	('بيانات ناقصة أو غير صحيحة', E'مرحباً {اسم العميل}،\nتوقف تنفيذ {اسم المنتج} لأننا نحتاج إلى: {المطلوب من العميل}\nتواصل معنا واذكر رقم الطلب {رقم الطلب}.', 'issue', 4);
