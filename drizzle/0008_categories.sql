CREATE TABLE "categories" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"badge" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"cta_label" text NOT NULL,
	"icon" text NOT NULL,
	"color" text NOT NULL,
	"sale_kind" text NOT NULL,
	"default_fields" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"delivery_steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_name_not_blank" CHECK (trim("categories"."name") <> ''),
	CONSTRAINT "categories_sale_kind_known" CHECK ("categories"."sale_kind" in ('permanent', 'subscription', 'rental'))
);
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "service_type" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "category_badge" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "category_color" text DEFAULT 'bone' NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "sale_kind" text DEFAULT 'permanent' NOT NULL;--> statement-breakpoint
-- The four sections the store had in its code until now.
INSERT INTO "categories" ("slug", "name", "badge", "summary", "cta_label", "icon", "color", "sale_kind", "default_fields", "delivery_steps", "position") VALUES
	('topup', 'شحن العملات', 'شحن فوري', 'V-Bucks وجواهر موبايل ليجندز تصل حسابك خلال دقائق.', 'اطلب الشحن الآن', 'bolt', 'brand', 'permanent', '[{"label":"معرّف اللاعب (Player ID)","helpText":"","type":"short_text","required":true,"options":[]}]', '[{"title":"اختر الباقة","detail":"حدد الكمية وتأكد أن الباقة تناسب لعبتك ومنصتك."},{"title":"أدخل معرّف حسابك","detail":"نشحن بطريقة رسمية وآمنة دون الحاجة لكلمة مرورك."},{"title":"استلم خلال دقائق","detail":"يظهر الرصيد في لعبتك وتبدأ الشراء فوراً."}]', 0),
	('game', 'ألعاب رقمية', 'لعبة كاملة', 'ألعاب بلايستيشن وإكس بوكس بتسليم رقمي مباشر.', 'اشترِ اللعبة الآن', 'gamepad', 'bone', 'permanent', '[]', '[{"title":"اطلب نسختك","detail":"سعر واضح بعملتك دون رسوم خفية."},{"title":"استلم المفتاح","detail":"مفتاح التفعيل الرسمي يصلك مباشرة بعد الدفع."},{"title":"حمّل وابدأ","detail":"فعّل اللعبة على منصتك واستمتع بها فوراً."}]', 1),
	('rental', 'تأجير الحسابات', 'تأجير حساب', 'حسابات نادرة ومكتبات ألعاب بإيجار يومي وشهري.', 'استأجر الحساب الآن', 'clock', 'tag', 'rental', '[]', '[{"title":"احجز المدة","detail":"اختر الحساب أو المكتبة وفترة الإيجار المناسبة."},{"title":"استلم بيانات الدخول","detail":"تصلك بيانات الحساب وخطوات التفعيل فور إتمام الطلب."},{"title":"العب طوال المدة","detail":"ضمان تشغيل كامل ودعم فني حتى نهاية الإيجار."}]', 2),
	('subscription', 'اشتراكات وبطاقات', 'اشتراك رقمي', 'Game Pass و PlayStation Plus بتفعيل رسمي فوري.', 'فعّل الاشتراك الآن', 'shield', 'lilac', 'subscription', '[]', '[{"title":"اختر الاشتراك","detail":"تأكد من المنصة والمدة المناسبة لك."},{"title":"استلم الكود","detail":"رمز التفعيل الرسمي يظهر بعد تأكيد الدفع."},{"title":"فعّل واستمتع","detail":"أدخل الرمز في متجر منصتك وابدأ اللعب."}]', 3);
--> statement-breakpoint
-- An unknown kind was shown as a game.
UPDATE "products" SET "service_type" = 'game' WHERE "service_type" NOT IN (SELECT "slug" FROM "categories");
--> statement-breakpoint
-- Old orders keep the names they show today.
UPDATE "order_items" SET "category_badge" = "c"."badge", "category_color" = "c"."color", "sale_kind" = "c"."sale_kind"
FROM "categories" AS "c"
WHERE "c"."slug" = "order_items"."service_type";
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_service_type_categories_slug_fk" FOREIGN KEY ("service_type") REFERENCES "public"."categories"("slug") ON DELETE no action ON UPDATE no action;