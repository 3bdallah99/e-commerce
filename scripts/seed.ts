import { eq, inArray, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { categories, productFields, products, user } from "@/db/schema";
import { auth } from "@/lib/auth";

const RETIRED_SLUGS = [
  "canvas-tote",
  "ceramic-mug",
  "wool-scarf",
  "cyberdeck-k75-keyboard",
  "phantom-x-wireless-mouse",
  "pulsewave-7-1-headset",
  "neonvision-oled-360-monitor",
  "vortex-haptic-controller",
  "hypergrid-rgb-desk-mat",
  "echo-studio-condenser-mic",
  "chronos-vr-neural-visor",
  "cyberpunk-2077-ultimate-edition",
  "steam-premier-account-rental-14d",
  "call-of-duty-black-ops-6",
];

const DIGITAL_CATALOG = [
  {
    slug: "mlbb-diamonds-1000",
    name: "شحن 1000 جوهرة Mobile Legends — باقة المحترفين",
    description:
      "اشحن حسابك في Mobile Legends: Bang Bang برصيد 1000 جوهرة بطريقة رسمية وآمنة، لشراء الأبطال والسكنات وتذاكر الموسم. أدخل معرّف الحساب (User ID) مع رقم السيرفر (Zone ID) أثناء إتمام الطلب.",
    serviceType: "topup",
    gameTitle: "Mobile Legends",
    platform: "Android / iOS",
    deliveryLabel: "شحن فوري بمعرّف الحساب",
    rentalDuration: null,
    imageUrl: "/products/mlbb-diamonds-1000.svg",
    bannerUrl: null,
    featured: false,
    priceMinor: 5200,
    stock: 60,
    active: true,
  },
  {
    slug: "mlbb-diamonds-86",
    name: "شحن 86 جوهرة Mobile Legends",
    description:
      "باقة البداية السريعة برصيد 86 جوهرة لحسابك في Mobile Legends: Bang Bang، مناسبة لشراء التذاكر والعناصر الصغيرة. أدخل User ID مع Zone ID لإتمام الشحن خلال دقائق.",
    serviceType: "topup",
    gameTitle: "Mobile Legends",
    platform: "Android / iOS",
    deliveryLabel: "شحن فوري بمعرّف الحساب",
    rentalDuration: null,
    imageUrl: "/products/mlbb-diamonds-86.svg",
    bannerUrl: null,
    featured: false,
    priceMinor: 590,
    stock: 120,
    active: true,
  },
  {
    slug: "fortnite-vbucks-13500",
    name: "شحن 13500 عملة V-Bucks فورتنايت — باقة المحترفين",
    description:
      "اشحن حسابك برصيد 13500 عملة V-Bucks بطريقة رسمية وآمنة بالكامل، صالحة لشراء الباتل باس وأحدث الحزم والسكنات النادرة في المتجر اليومي عبر جميع المنصات المرتبطة.",
    serviceType: "topup",
    gameTitle: "Fortnite",
    platform: "جميع المنصات",
    deliveryLabel: "شحن رسمي فوري خلال دقائق",
    rentalDuration: null,
    imageUrl: "/products/fortnite-vbucks-13500.jpg",
    bannerUrl: "/hero/vbucks-hero.jpg",
    featured: true,
    priceMinor: 31900,
    stock: 35,
    active: true,
  },
  {
    slug: "fortnite-vip-account-rental-7d",
    name: "تأجير حساب فورتنايت نادر (+180 سكن ومواسم قديمة)",
    description:
      "استمتع باللعب بحساب فورتنايت مميز يضم أكثر من 180 سكن ورقصات وفؤوس نادرة من المواسم الأولى لمدة 7 أيام كاملة، مع تسليم فوري وضمان تشغيل متواصل طوال فترة الإيجار.",
    serviceType: "rental",
    gameTitle: "Fortnite",
    platform: "PS5 / Xbox",
    deliveryLabel: "تسليم فوري لبيانات الحساب",
    rentalDuration: "إيجار 7 أيام",
    imageUrl: "/products/fortnite-vip-rental.jpg",
    bannerUrl: "/hero/vbucks-hero.jpg",
    featured: true,
    priceMinor: 6900,
    stock: 3,
    active: true,
  },
  {
    slug: "pubg-mobile-uc-3850",
    name: "شحن 3850 شدة PUBG Mobile UC — باقة الرويال باس",
    description:
      "اشحن حسابك في PUBG Mobile برصيد 3850 شدة UC رسمية وفورية عبر معرّف اللاعب فقط (Player ID) دون الحاجة لكلمة المرور، مثالية لفتح الرويال باس وصناديق الأسلحة النادرة.",
    serviceType: "topup",
    gameTitle: "PUBG Mobile",
    platform: "Android / iOS",
    deliveryLabel: "شحن فوري بمعرّف اللاعب (Player ID)",
    rentalDuration: null,
    imageUrl: "/products/pubg-uc-3850.svg",
    bannerUrl: "/hero/pubg-uc-hero.svg",
    featured: true,
    priceMinor: 18500,
    stock: 45,
    active: true,
  },
  {
    slug: "pubg-mobile-uc-660",
    name: "شحن 660 شدة PUBG Mobile UC",
    description:
      "باقة شحن سريعة برصيد 660 شدة UC في PUBG Mobile تُشحن رسمياً إلى معرّف اللاعب (Player ID) خلال دقائق.",
    serviceType: "topup",
    gameTitle: "PUBG Mobile",
    platform: "Android / iOS",
    deliveryLabel: "شحن فوري بمعرّف اللاعب (Player ID)",
    rentalDuration: null,
    imageUrl: "/products/pubg-uc-660.svg",
    bannerUrl: null,
    featured: false,
    priceMinor: 3700,
    stock: 90,
    active: true,
  },
  {
    slug: "ps5-aaa-library-rental-30d",
    name: "تأجير حساب مكتبة ألعاب القصة الشاملة (+15 لعبة كبرى)",
    description:
      "وفّر تكلفة شراء الألعاب الفردية واستأجر حساباً يضم أكثر من 15 لعبة قصة ومغامرات من أقوى إصدارات الجيل الجديد لمدة 30 يوماً كاملة مع إمكانية التمديد بسهولة.",
    serviceType: "rental",
    gameTitle: "PlayStation 5",
    platform: "PS5",
    deliveryLabel: "تسليم فوري وتفعيل مضمون",
    rentalDuration: "إيجار 30 يوماً",
    imageUrl: "/products/ps5-library-rental.jpg",
    bannerUrl: "/hero/vip-library-hero.jpg",
    featured: true,
    priceMinor: 11500,
    stock: 4,
    active: true,
  },
  {
    slug: "fortnite-vbucks-5000",
    name: "شحن 5000 عملة V-Bucks فورتنايت",
    description:
      "باقة شحن سريعة برصيد 5000 عملة V-Bucks مع مكافأة إضافية مضمّنة، تُشحن مباشرة لحسابك بطريقة آمنة لتقتني أزياء الموسم الجديد وحزم البطولات فوراً.",
    serviceType: "topup",
    gameTitle: "Fortnite",
    platform: "جميع المنصات",
    deliveryLabel: "شحن فوري خلال دقائق",
    rentalDuration: null,
    imageUrl: "/products/fortnite-vbucks-5000.jpg",
    bannerUrl: null,
    featured: false,
    priceMinor: 13900,
    stock: 50,
    active: true,
  },
  {
    slug: "ea-sports-fc-26-full",
    name: "لعبة EA Sports FC — النسخة الرقمية الكاملة",
    description:
      "عش أجواء البطولات العالمية وطور الألتيميت تيم مع أحدث نسخة رقمية كاملة من لعبة كرة القدم الأكثر شعبية، جاهزة للتفعيل والتحميل الفوري.",
    serviceType: "game",
    gameTitle: "EA Sports FC",
    platform: "PS5 / Xbox",
    deliveryLabel: "تسليم رقمي فوري",
    rentalDuration: null,
    imageUrl: "/products/ea-sports-fc.jpg",
    bannerUrl: null,
    featured: false,
    priceMinor: 21900,
    stock: 24,
    active: true,
  },
  {
    slug: "gta-v-premium-online",
    name: "لعبة Grand Theft Auto V مع حزمة الأونلاين المميزة",
    description:
      "تتضمن طور القصة الكامل وعالم الأونلاين المتجدد مع حزمة البداية الإجرامية ومكافآت نقدية وممتلكات وسيارات داخل اللعبة للانطلاق بقوة منذ اليوم الأول.",
    serviceType: "game",
    gameTitle: "GTA V",
    platform: "PS5 / Xbox",
    deliveryLabel: "مفتاح تفعيل رقمي فوري",
    rentalDuration: null,
    imageUrl: "/products/gta-v-online.jpg",
    bannerUrl: null,
    featured: false,
    priceMinor: 8900,
    stock: 40,
    active: true,
  },
  {
    slug: "xbox-game-pass-ultimate-3m",
    name: "اشتراك Xbox Game Pass Ultimate لمدة 3 أشهر",
    description:
      "وصول غير محدود لمئات الألعاب القوية على إكس بوكس منذ يوم إصدارها الأول، مع ميزة اللعب الجماعي عبر الإنترنت وعضوية الألعاب الرياضية المدمجة.",
    serviceType: "subscription",
    gameTitle: "Xbox Game Pass",
    platform: "Xbox",
    deliveryLabel: "كود رقمي فوري",
    rentalDuration: "اشتراك 90 يوماً",
    imageUrl: "/products/xbox-game-pass.jpg",
    bannerUrl: null,
    featured: false,
    priceMinor: 14500,
    stock: 28,
    active: true,
  },
  {
    slug: "playstation-plus-extra-12m",
    name: "اشتراك PlayStation Plus Extra لمدة 12 شهراً",
    description:
      "عام كامل من اللعب الجماعي عبر الشبكة مع كتالوج ضخم يضم مئات ألعاب بلايستيشن 4 وبلايستيشن 5 القابلة للتحميل، بالإضافة إلى الألعاب الشهرية المجانية والخصومات الحصرية.",
    serviceType: "subscription",
    gameTitle: "PlayStation Plus",
    platform: "PS5 / PS4",
    deliveryLabel: "تفعيل رسمي فوري",
    rentalDuration: "اشتراك 12 شهراً",
    imageUrl: "/products/playstation-plus.jpg",
    bannerUrl: null,
    featured: false,
    priceMinor: 39900,
    stock: 12,
    active: true,
  },
];

await db
  .update(products)
  .set({ active: false })
  .where(inArray(products.slug, RETIRED_SLUGS));

// The migrations add the first categories. The admin may have deleted some.
const categorySlugs = new Set(
  (await db.select({ slug: categories.slug }).from(categories)).map(
    ({ slug }) => slug,
  ),
);

await db
  .insert(products)
  .values(
    DIGITAL_CATALOG.filter((product) => categorySlugs.has(product.serviceType)),
  )
  .onConflictDoUpdate({
    target: products.slug,
    set: {
      name: sql`excluded.name`,
      description: sql`excluded.description`,
      serviceType: sql`excluded.service_type`,
      gameTitle: sql`excluded.game_title`,
      platform: sql`excluded.platform`,
      deliveryLabel: sql`excluded.delivery_label`,
      rentalDuration: sql`excluded.rental_duration`,
      imageUrl: sql`excluded.image_url`,
      bannerUrl: sql`excluded.banner_url`,
      featured: sql`excluded.featured`,
      priceMinor: sql`excluded.price_minor`,
      stock: sql`excluded.stock`,
      // A product the admin archived stays archived.
      active: sql`excluded.active and ${products.archivedAt} is null`,
    },
  });

type SampleField = Omit<typeof productFields.$inferInsert, "productId">;

const PUBG_FIELDS: SampleField[] = [
  { label: "معرّف اللاعب (Player ID)", type: "number", required: true },
];
const MLBB_FIELDS: SampleField[] = [
  { label: "معرّف الحساب (User ID)", type: "number", required: true },
  { label: "رقم السيرفر (Zone ID)", type: "number", required: true },
];
const FORTNITE_FIELDS: SampleField[] = [
  { label: "اسم حساب Epic Games", type: "short_text", required: true },
];

const SAMPLE_FIELDS: Record<string, SampleField[]> = {
  "pubg-mobile-uc-3850": PUBG_FIELDS,
  "pubg-mobile-uc-660": PUBG_FIELDS,
  "mlbb-diamonds-1000": MLBB_FIELDS,
  "mlbb-diamonds-86": MLBB_FIELDS,
  "fortnite-vbucks-13500": FORTNITE_FIELDS,
  "fortnite-vbucks-5000": FORTNITE_FIELDS,
};

for (const [slug, fields] of Object.entries(SAMPLE_FIELDS)) {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, slug));
  if (!product) continue;
  const existing = await db.$count(
    productFields,
    eq(productFields.productId, product.id),
  );
  if (existing > 0) continue;
  await db.insert(productFields).values(
    fields.map((field, position) => ({
      ...field,
      position,
      productId: product.id,
    })),
  );
}

console.log("Sample products are in place");

// No fallback values: a known password must never reach a real store.
const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "";

if (adminEmail && adminPassword.length >= 8) {
  const [existingAdmin] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, adminEmail))
    .limit(1);

  if (!existingAdmin) {
    await auth.api.signUpEmail({
      body: {
        name: "مدير بلاي فولت",
        email: adminEmail,
        password: adminPassword,
      },
    });
  }

  await db
    .update(user)
    .set({ role: "admin" })
    .where(eq(user.email, adminEmail));

  console.log(`Admin account ready: ${adminEmail}`);
}

await pool.end();
