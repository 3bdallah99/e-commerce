import { describe, expect, it } from "vitest";
import { directContacts, hasContact, socialLinks } from "./contact";
import { storeMetadata } from "./metadata";
import {
  completeSections,
  DEFAULT_SETTINGS,
  HOME_SECTION_IDS,
  mergeSettings,
} from "./settings";

describe("mergeSettings", () => {
  it("shows the usual look when nothing is saved", () => {
    expect(mergeSettings([])).toEqual(DEFAULT_SETTINGS);
  });

  it("changes only the part that was saved", () => {
    const settings = mergeSettings([
      { key: "ticker", value: { enabled: false, messages: ["عرض اليوم"] } },
      { key: "something-old", value: { any: "thing" } },
    ]);
    expect(settings).toEqual({
      ...DEFAULT_SETTINGS,
      ticker: { enabled: false, messages: ["عرض اليوم"] },
    });
  });

  it("fills in what a part did not have yet when it was saved", () => {
    const { identity } = mergeSettings([
      { key: "identity", value: { name: "متجر آخر", palette: "gone" } },
    ]);
    expect(identity).toEqual({
      ...DEFAULT_SETTINGS.identity,
      name: "متجر آخر",
      palette: "royal",
    });
  });
});

describe("completeSections", () => {
  const section = (id: string, hidden = false) =>
    ({ id, hidden, title: id, text: "" }) as never;

  it("keeps the admin's order and adds what is missing", () => {
    const ids = completeSections([
      section("catalog"),
      section("spotlight"),
      section("spotlight"),
      section("unknown"),
    ]).map(({ id }) => id);
    expect(ids).toEqual(["catalog", "spotlight", "categories", "carousel"]);
    expect(new Set(ids)).toEqual(new Set(HOME_SECTION_IDS));
  });

  it("never hides the catalog, where every link leads", () => {
    const sections = completeSections([
      section("catalog", true),
      section("carousel", true),
    ]);
    expect(sections.find(({ id }) => id === "catalog")?.hidden).toBe(false);
    expect(sections.find(({ id }) => id === "carousel")?.hidden).toBe(true);
  });
});

describe("contact links", () => {
  const { contact } = DEFAULT_SETTINGS;

  it("shows nothing until the admin fills something in", () => {
    expect(hasContact(contact)).toBe(false);
    expect(hasContact({ ...contact, hours: "كل يوم" })).toBe(false);
    expect(hasContact({ ...contact, email: "help@example.com" })).toBe(true);
  });

  it("starts a WhatsApp message with the order's number", () => {
    const [whatsapp] = directContacts(
      { ...contact, whatsapp: "966512345678" },
      "بخصوص الطلب PV-1",
    );
    expect(whatsapp.href).toBe(
      `https://wa.me/966512345678?text=${encodeURIComponent("بخصوص الطلب PV-1")}`,
    );
    expect(whatsapp.value).toBe("+966512345678");
  });

  it("lists accounts in one order", () => {
    const social = {
      x: "https://x.com/a",
      instagram: "https://instagram.com/a",
    };
    expect(socialLinks({ ...contact, social }).map(({ key }) => key)).toEqual([
      "instagram",
      "x",
    ]);
  });
});

describe("storeMetadata", () => {
  const { identity } = DEFAULT_SETTINGS;

  it("uses the picture with the first name only under that name", () => {
    expect(storeMetadata(identity).openGraph?.images).toEqual([
      { url: "/brand/share.png", width: 1200, height: 630 },
    ]);
    expect(
      storeMetadata({ ...identity, name: "متجر آخر" }).openGraph?.images,
    ).toBeUndefined();
    expect(
      storeMetadata({ ...identity, name: "متجر آخر", logoUrl: "/media/1" })
        .openGraph?.images,
    ).toEqual(["/media/1"]);
  });

  it("names the store in every title", () => {
    const { title } = storeMetadata({
      ...identity,
      name: "متجر",
      headline: "",
    });
    expect(title).toEqual({ default: "متجر", template: "%s | متجر" });
  });
});
