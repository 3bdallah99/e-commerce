import type { CategoryIcon } from "@/db/schema";
import { SOCIALS } from "@/features/appearance/contact";
import { PALETTES, type PaletteName } from "@/features/appearance/palettes";
import {
  type Contact,
  type Footer,
  type Game,
  HOME_SECTION_IDS,
  type Home,
  type HomeSection,
  type HomeSectionId,
  type Identity,
  MAX_CAROUSEL,
  SOCIAL_KEYS,
  type SocialKey,
  type Ticker,
} from "@/features/appearance/settings";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { CATEGORY_ICONS } from "@/features/catalog/category-icons";
import { toLatinDigits } from "@/lib/arabic";
import { fullPhoneDigits } from "@/lib/phone";
import { type Checked, checked, InvalidInput, type Raw, text } from "../input";
import { isSlug, suggestSlug } from "../validation";
import { MAX, NAME_SEPARATOR } from "./limits";

/** The rows of an editor, sent as JSON. */
function rows(raw: unknown, label: string, max: number): Raw[] {
  let list: unknown;
  try {
    list = JSON.parse(String(raw));
  } catch {
    list = null;
  }
  if (!Array.isArray(list)) throw new InvalidInput("البيانات غير صالحة.");
  if (list.length > max) {
    throw new InvalidInput(`${label}: الحد الأقصى ${max}.`);
  }
  return list.map((item) => (item ?? {}) as Raw);
}

/** Only images uploaded to this store, never an address somewhere else. */
function uploadedImage(raw: unknown): string | null {
  const value = typeof raw === "string" ? raw : "";
  if (!value) return null;
  const id = /^\/media\/([0-9a-f-]+)$/.exec(value)?.[1];
  if (!id || !isValidUuid(id)) {
    throw new InvalidInput("الصورة غير صالحة. ارفعها مرة أخرى.");
  }
  return value;
}

function isPalette(value: unknown): value is PaletteName {
  return typeof value === "string" && Object.hasOwn(PALETTES, value);
}

export function validateIdentity(raw: Raw): Checked<Identity> {
  return checked(() => {
    if (!isPalette(raw.palette)) throw new InvalidInput("اختر ألوان المتجر.");
    const logoUrl = uploadedImage(raw.logoUrl);
    return {
      name: text(raw.name, "اسم المتجر", MAX.name, 2),
      latinName: text(raw.latinName, "الاسم بالإنجليزية", MAX.latinName),
      headline: text(raw.headline, "عنوان المتجر", MAX.headline),
      description: text(
        raw.description,
        "وصف المتجر",
        MAX.description,
        20,
      ).replace(/\s+/g, " "),
      palette: raw.palette,
      logoUrl,
      iconUrl: logoUrl && uploadedImage(raw.iconUrl),
      // Without a logo the name is all there is to read.
      showName: !logoUrl || raw.showName === "on",
      shareImageUrl: uploadedImage(raw.shareImageUrl),
    };
  });
}

/** Each product once, in the order given. */
function productIds(value: unknown, label: string, max: number): string[] {
  const invalid = new InvalidInput(`${label}: القائمة غير صالحة.`);
  if (!Array.isArray(value)) throw invalid;
  const list = [...new Set(value.map((id) => String(id).toLowerCase()))];
  if (!list.every(isValidUuid)) throw invalid;
  if (list.length > max) {
    throw new InvalidInput(`${label}: الحد الأقصى ${max}.`);
  }
  return list;
}

function parseJson(raw: unknown): unknown {
  try {
    return JSON.parse(String(raw));
  } catch {
    return null;
  }
}

function isSectionId(value: unknown): value is HomeSectionId {
  return (HOME_SECTION_IDS as readonly unknown[]).includes(value);
}

export function validateHome(raw: Raw): Checked<Home> {
  return checked(() => {
    const sections = rows(raw.sections, "أجزاء الصفحة", 20).map(
      (row): HomeSection => {
        if (!isSectionId(row.id)) throw new InvalidInput("البيانات غير صالحة.");
        return {
          id: row.id,
          // Every link to the store leads to the catalog.
          hidden: row.hidden === true && row.id !== "catalog",
          title: text(row.title, "عنوان الجزء", MAX.sectionTitle),
          text: text(row.text, "النص تحت العنوان", MAX.sectionText),
        };
      },
    );
    const ids = new Set(sections.map(({ id }) => id));
    if (
      ids.size !== HOME_SECTION_IDS.length ||
      sections.length !== HOME_SECTION_IDS.length
    ) {
      throw new InvalidInput("البيانات غير صالحة. حدّث الصفحة وحاول مجدداً.");
    }
    return {
      sections,
      carousel: productIds(
        parseJson(raw.carousel),
        "منتجات العروض الدوّارة",
        MAX_CAROUSEL,
      ),
      searchHint: text(raw.searchHint, "نص خانة البحث", MAX.searchHint),
    };
  });
}

/**
 * The featured products before and after the admin's changes. Only the
 * difference is applied, so a product featured elsewhere meanwhile stays.
 */
export function validateFeatured(
  raw: unknown,
): Checked<{ order: string[]; removed: string[] }> {
  return checked(() => {
    const ids = (value: unknown) => productIds(value, "المنتجات المميزة", 200);
    const lists = (parseJson(raw) ?? {}) as Raw;
    const order = ids(lists.after);
    return {
      order,
      removed: ids(lists.before).filter((id) => !order.includes(id)),
    };
  });
}

export function validateTicker(raw: Raw): Checked<Ticker> {
  return checked(() => {
    const messages = rows(raw.messages, "الجمل", MAX.messages)
      .map((row) => text(row.text, "الجملة", MAX.message))
      .filter(Boolean);
    const enabled = raw.enabled === "on";
    if (enabled && messages.length === 0) {
      throw new InvalidInput("اكتب جملة واحدة على الأقل، أو أوقف الشريط.");
    }
    return { enabled, messages };
  });
}

/** `random` makes the ending of a link that would otherwise be taken. */
export function validateGames(
  raw: unknown,
  random: () => string,
): Checked<{ list: Game[] }> {
  return checked(() => {
    const items = rows(raw, "الألعاب", MAX.games);
    const taken = new Set<string>();
    for (const { key } of items) {
      if (!key) continue;
      if (typeof key !== "string" || !isSlug(key) || taken.has(key)) {
        throw new InvalidInput("البيانات غير صالحة. حدّث الصفحة وحاول مجدداً.");
      }
      taken.add(key);
    }

    const list = items.map((row, index): Game => {
      const label = text(row.label, `اسم الزر ${index + 1}`, MAX.gameLabel, 2);
      const match = [
        ...new Set(
          text(row.match, `الاسم في المنتجات لـ«${label}»`, MAX.gameMatch, 1)
            .split(NAME_SEPARATOR)
            .map((name) => name.trim())
            .filter(Boolean),
        ),
      ];
      // One letter would be found in nearly every product.
      if (match.length === 0 || match.some((name) => name.length < 2)) {
        throw new InvalidInput(
          `الاسم في المنتجات لـ«${label}»: اكتب حرفين على الأقل لكل اسم.`,
        );
      }

      let key = typeof row.key === "string" ? row.key : "";
      if (!key) {
        // Reads better in a link without the ending, when nothing else has it.
        const suggested = suggestSlug(match[0], random(), "game");
        const plain = suggested.slice(0, suggested.lastIndexOf("-"));
        key = taken.has(plain) ? suggested : plain;
        taken.add(key);
      }
      return {
        key,
        label,
        match,
        words: text(row.words, `الكلمات الأخرى لـ«${label}»`, MAX.gameWords),
        hidden: row.hidden === true,
      };
    });
    return { list };
  });
}

function isIcon(value: unknown): value is CategoryIcon {
  return typeof value === "string" && Object.hasOwn(CATEGORY_ICONS, value);
}

export function validateFooter(raw: Raw): Checked<Footer> {
  return checked(() => {
    const slogan = text(raw.slogan, "الشعار", MAX.slogan);
    const highlight = text(raw.highlight, "الكلمة المميزة", MAX.slogan);
    if (slogan && highlight && !slogan.includes(highlight)) {
      throw new InvalidInput(
        `الكلمة المميزة «${highlight}» غير موجودة في الشعار. اكتبها كما هي فيه.`,
      );
    }
    return {
      slogan,
      highlight: slogan && highlight,
      latinLine: text(raw.latinLine, "السطر الإنجليزي", MAX.latinLine),
      about: text(raw.about, "النبذة", MAX.about),
      promisesTitle: text(raw.promisesTitle, "عنوان الوعود", MAX.sectionTitle),
      promises: rows(raw.promises, "الوعود", MAX.promises)
        .map((row) => {
          if (!isIcon(row.icon)) throw new InvalidInput("اختر أيقونة لكل وعد.");
          return { icon: row.icon, text: text(row.text, "الوعد", MAX.promise) };
        })
        .filter((promise) => promise.text),
      showCurrencies: raw.showCurrencies === "on",
      closing: text(raw.closing, "السطر الأخير", MAX.closing),
    };
  });
}

/** Invisible marks come along when a number or link is copied from a chat. */
const visible = (raw: unknown) =>
  toLatinDigits(typeof raw === "string" ? raw : "").trim();

/** The digits of a number with its country code, as WhatsApp links need it. */
function phoneNumber(raw: unknown, label: string): string {
  const typed = visible(raw);
  if (!typed) return "";
  const digits = fullPhoneDigits(typed);
  if (!digits) {
    throw new InvalidInput(
      `${label}: اكتب الرقم كاملاً ويبدأ برمز الدولة، مثل 966512345678.`,
    );
  }
  return digits;
}

function emailAddress(raw: unknown): string {
  const value = visible(raw).toLowerCase();
  if (!value) return "";
  if (
    value.length > MAX.email ||
    !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(value)
  ) {
    throw new InvalidInput("اكتب بريداً إلكترونياً صحيحاً.");
  }
  return value;
}

/** Takes a link or just the name of the account. */
export function socialLink(key: SocialKey, raw: unknown): string {
  const { label, hosts, profile } = SOCIALS[key];
  const value = visible(raw);
  if (!value) return "";
  const invalid = new InvalidInput(
    `${label}: اكتب اسم الحساب، أو الصق رابطه كاملاً.`,
  );
  if (value.length > MAX.social) throw invalid;

  if (!value.includes("/")) {
    const name = value.replace(/^@/, "");
    if (!/^[\p{L}\p{N}._-]{2,60}$/u.test(name)) throw invalid;
    return profile + encodeURIComponent(name);
  }

  const address = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(address)) throw invalid;
  const url = new URL(address);
  const known = hosts.some(
    (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
  );
  if (!known || url.username || url.password || url.port) throw invalid;
  if (url.pathname === "/") throw invalid;
  url.protocol = "https:";
  return url.href;
}

export function validateContact(raw: Raw): Checked<Contact> {
  return checked(() => {
    const social: Contact["social"] = {};
    for (const key of SOCIAL_KEYS) {
      const link = socialLink(key, raw[key]);
      if (link) social[key] = link;
    }
    return {
      whatsapp: phoneNumber(raw.whatsapp, "واتساب"),
      phone: phoneNumber(raw.phone, "رقم الاتصال"),
      email: emailAddress(raw.email),
      hours: text(raw.hours, "أوقات الرد", MAX.hours),
      social,
    };
  });
}

export function validatePage(
  raw: Raw,
): Checked<{ title: string; body: string; published: boolean }> {
  return checked(() => {
    const title = text(raw.title, "عنوان الصفحة", MAX.pageTitle, 2);
    const body = text(raw.body, "نص الصفحة", MAX.pageBody);
    const published = raw.published === "true";
    if (published && !body) {
      throw new InvalidInput("اكتب نص الصفحة قبل نشرها.");
    }
    return { title, body, published };
  });
}
