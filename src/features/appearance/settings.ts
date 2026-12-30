import type { CategoryIcon } from "@/db/schema";
import type { ProductField } from "@/features/catalog/field-answers";
import { PALETTES, type PaletteName } from "./palettes";

export type Identity = {
  name: string;
  /** Small English text under the name; may be empty. */
  latinName: string;
  /** Follows the name in the browser tab and in search results. */
  headline: string;
  description: string;
  palette: PaletteName;
  /** Null for the store's own mark. */
  logoUrl: string | null;
  /** The logo again as a small square, for browser tabs. */
  iconUrl: string | null;
  /** Off when the logo already has the name in it. */
  showName: boolean;
  /** The picture shown when somebody shares a link to the store. */
  shareImageUrl: string | null;
};

export const HOME_SECTION_IDS = [
  "spotlight",
  "categories",
  "carousel",
  "catalog",
] as const;
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export type HomeSection = {
  id: HomeSectionId;
  hidden: boolean;
  /** Both may be empty. */
  title: string;
  text: string;
};

export type Home = {
  sections: HomeSection[];
  /** Ids of the products in the `carousel` part. Empty for the usual ones. */
  carousel: string[];
  searchHint: string;
};

/** How many featured products the top of the home page shows. */
export const MAX_SPOTLIGHT = 6;

/** How many products the `carousel` part of the home page shows. */
export const MAX_CAROUSEL = 10;

export type Ticker = { enabled: boolean; messages: string[] };

/** A game or platform customers can filter and search by. */
export type Game = {
  /** Used in links such as `/?game=pubg`. */
  key: string;
  /** The text on the button. */
  label: string;
  /** How products name it. One of them in a product is enough. */
  match: string[];
  /** Other words customers type to find it. */
  words: string;
  /** Without a button it still helps the search. */
  hidden: boolean;
};

export type StorePromise = { icon: CategoryIcon; text: string };

export type Footer = {
  /** Empty to leave out the coloured band. */
  slogan: string;
  /** The part of the slogan in yellow; may be empty. */
  highlight: string;
  latinLine: string;
  about: string;
  promisesTitle: string;
  promises: StorePromise[];
  showCurrencies: boolean;
  closing: string;
};

export const SOCIAL_KEYS = [
  "instagram",
  "tiktok",
  "snapchat",
  "x",
  "youtube",
  "telegram",
  "facebook",
  "discord",
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

export type Contact = {
  /** Digits only, starting with the country code. */
  whatsapp: string;
  phone: string;
  email: string;
  hours: string;
  /** Full links. */
  social: Partial<Record<SocialKey, string>>;
};

export const PHONE_RULES = ["required", "optional", "hidden"] as const;
export type PhoneRule = (typeof PHONE_RULES)[number];

/** What customers fill in for the whole order, besides name and email. */
export type CheckoutSettings = {
  phone: PhoneRule;
  notes: boolean;
  /** The admin's own questions. Their ids come from the server. */
  fields: ProductField[];
};

/** Paying by a transfer that the admin confirms by hand. */
export type Transfer = {
  enabled: boolean;
  /** Where to send the money. May hold simple formatting. */
  instructions: string;
};

export type StoreSettings = {
  identity: Identity;
  home: Home;
  ticker: Ticker;
  games: { list: Game[] };
  footer: Footer;
  contact: Contact;
  checkout: CheckoutSettings;
  transfer: Transfer;
};

export type SettingsKey = keyof StoreSettings;

/** How the store looks until the admin changes something. */
export const DEFAULT_SETTINGS: StoreSettings = {
  identity: {
    name: "بلاي فولت",
    latinName: "PLAYVAULT",
    headline: "شحن ألعاب، مفاتيح رقمية وتأجير حسابات",
    description:
      "بلاي فولت: اشحن عملات فورتنايت وببجي موبايل وموبايل ليجندز فوراً، واشترِ الألعاب الرقمية، واستأجر الحسابات بعملتك المحلية.",
    palette: "royal",
    logoUrl: null,
    iconUrl: null,
    showName: true,
    shareImageUrl: null,
  },
  home: {
    sections: [
      {
        id: "spotlight",
        hidden: false,
        title: "عروض اليوم المميزة",
        text: "",
      },
      { id: "categories", hidden: false, title: "", text: "" },
      {
        id: "carousel",
        hidden: false,
        title: "دوّر وشوف",
        text: "كل حركة تكشف عرضاً جديداً.",
      },
      {
        id: "catalog",
        hidden: false,
        title: "تصفّح جميع العروض",
        text: "اختر ما يناسبك وأضفه إلى سلتك.",
      },
    ],
    carousel: [],
    searchHint: "ابحث عن V-Bucks أو موبايل ليجندز أو حساب…",
  },
  ticker: {
    enabled: true,
    messages: [
      "شحن فوري لعملات الألعاب",
      "تأجير حسابات نادرة",
      "مفاتيح ألعاب أصلية",
      "ببجي موبايل • موبايل ليجندز • فورتنايت • بلايستيشن • إكس بوكس",
      "أسعارنا بعملتك",
    ],
  },
  games: {
    list: [
      {
        key: "fortnite",
        label: "فورتنايت • Fortnite",
        match: ["fortnite"],
        words: "فورت نايت فيبوكس",
        hidden: false,
      },
      {
        key: "pubg",
        label: "ببجي موبايل • PUBG Mobile",
        match: ["pubg"],
        words: "بوبجي",
        hidden: false,
      },
      {
        key: "mlbb",
        label: "موبايل ليجندز • Mobile Legends",
        match: ["mobile legends"],
        words: "ليجند جواهر",
        hidden: false,
      },
      {
        key: "playstation",
        label: "بلايستيشن • PS5",
        match: ["playstation", "ps5", "ps4"],
        words: "بلاي ستيشن سوني",
        hidden: false,
      },
      {
        key: "xbox",
        label: "إكس بوكس • Xbox",
        match: ["xbox"],
        words: "إكسبوكس",
        hidden: false,
      },
      {
        key: "fc",
        label: "كرة القدم • EA FC",
        // Every year's game has another number, such as "FC 26".
        match: ["fc"],
        words: "فيفا fifa",
        hidden: false,
      },
      {
        key: "gta",
        label: "قراند • GTA",
        match: ["gta", "grand theft auto"],
        words: "جراند جي تي ايه",
        hidden: true,
      },
    ],
  },
  footer: {
    slogan: "اشحن. العب. كرّر.",
    highlight: "العب.",
    latinLine: "PLAYVAULT · SINCE 2026",
    about:
      "متجرنا لشحن عملات الألعاب، وشراء الألعاب الرقمية، وتأجير الحسابات. كل شيء يُسلَّم رقمياً وبسعر واضح بعملتك.",
    promisesTitle: "وعودنا",
    promises: [
      { icon: "bolt", text: "تسليم رقمي فوري للأكواد والحسابات والشحن" },
      { icon: "shield", text: "ضمان كامل طوال مدة تأجير الحساب" },
    ],
    showCurrencies: true,
    closing: "صُنع للاعبين، بيد لاعبين",
  },
  contact: { whatsapp: "", phone: "", email: "", hours: "", social: {} },
  checkout: { phone: "optional", notes: true, fields: [] },
  transfer: { enabled: false, instructions: "" },
};

/** Every section once, so an old or incomplete list cannot lose one. */
export function completeSections(saved: readonly HomeSection[]): HomeSection[] {
  const known = saved.filter(
    ({ id }, index) =>
      HOME_SECTION_IDS.includes(id) &&
      saved.findIndex((section) => section.id === id) === index,
  );
  const missing = DEFAULT_SETTINGS.home.sections.filter(
    ({ id }) => !known.some((section) => section.id === id),
  );
  // Every link to the store leads to the catalog, so it is always there.
  return [...known, ...missing].map((section) =>
    section.id === "catalog" ? { ...section, hidden: false } : section,
  );
}

/** Puts what the admin saved over the usual look. */
export function mergeSettings(
  rows: readonly { key: string; value: Record<string, unknown> }[],
): StoreSettings {
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingsKey[]) {
    const saved = rows.find((row) => row.key === key)?.value;
    if (saved) {
      Object.assign(settings, {
        [key]: { ...DEFAULT_SETTINGS[key], ...saved },
      });
    }
  }

  settings.home = {
    ...settings.home,
    sections: completeSections(settings.home.sections),
  };
  if (!Object.hasOwn(PALETTES, settings.identity.palette)) {
    settings.identity = { ...settings.identity, palette: "royal" };
  }
  return settings;
}
