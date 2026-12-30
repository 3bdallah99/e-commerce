import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  HOME_SECTION_IDS,
  MAX_CAROUSEL,
} from "@/features/appearance/settings";
import {
  socialLink,
  validateContact,
  validateFeatured,
  validateFooter,
  validateGames,
  validateHome,
  validateIdentity,
  validatePage,
  validateTicker,
} from "./validation";

const ID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const THIRD = "33333333-3333-4333-8333-333333333333";

function data<T>(result: { ok: true; data: T } | { ok: false; error: string }) {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

describe("validateIdentity", () => {
  const input = {
    name: "  متجر الألعاب ",
    latinName: "",
    headline: "",
    description: "متجر يبيع بطاقات\r\nالألعاب الرقمية.",
    palette: "blue",
    logoUrl: "",
    iconUrl: "",
    shareImageUrl: "",
  };

  it("reads a store without a logo", () => {
    expect(data(validateIdentity(input))).toEqual({
      name: "متجر الألعاب",
      latinName: "",
      headline: "",
      description: "متجر يبيع بطاقات الألعاب الرقمية.",
      palette: "blue",
      logoUrl: null,
      iconUrl: null,
      // Without a logo there is nothing but the name to show.
      showName: true,
      shareImageUrl: null,
    });
  });

  it("hides the name only beside a logo", () => {
    const logo = { logoUrl: `/media/${ID}`, iconUrl: `/media/${OTHER}` };
    const result = data(validateIdentity({ ...input, ...logo }));
    expect(result).toMatchObject({ ...logo, showName: false });
  });

  it.each([
    "https://example.com/logo.png",
    "//example.com/logo.png",
    "/media/../admin",
    `/media/${ID}?x=1`,
    "javascript:alert(1)",
  ])("refuses a picture that was not uploaded here: %s", (logoUrl) => {
    expect(validateIdentity({ ...input, logoUrl }).ok).toBe(false);
  });

  it.each(["", "purple", "constructor", "red; } body {"])(
    "refuses the unknown colours «%s»",
    (palette) => {
      expect(validateIdentity({ ...input, palette }).ok).toBe(false);
    },
  );
});

describe("validateHome", () => {
  const sections = DEFAULT_SETTINGS.home.sections;
  const read = (list: unknown, carousel: unknown = []) =>
    validateHome({
      sections: JSON.stringify(list),
      carousel: JSON.stringify(carousel),
      searchHint: "ابحث",
    });

  it("keeps the order and what is hidden, but never hides the catalog", () => {
    const saved = data(
      read([...sections].reverse().map((s) => ({ ...s, hidden: true }))),
    );
    expect(saved.sections.map(({ id }) => id)).toEqual(
      [...HOME_SECTION_IDS].reverse(),
    );
    expect(saved.sections.map(({ hidden }) => hidden)).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it("refuses a missing, repeated or unknown part", () => {
    expect(read(sections.slice(1)).ok).toBe(false);
    expect(read([...sections.slice(1), sections[1]]).ok).toBe(false);
    expect(read([...sections.slice(1), { id: "other" }]).ok).toBe(false);
    expect(
      validateHome({ sections: "{", carousel: "[]", searchHint: "" }).ok,
    ).toBe(false);
  });

  it("keeps the chosen products once each, in the admin's order", () => {
    const { carousel } = data(read(sections, [THIRD, ID, THIRD]));
    expect(carousel).toEqual([THIRD, ID]);
  });

  it("refuses products that are not ids, or too many of them", () => {
    const id = (n: number) =>
      `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const many = Array.from({ length: MAX_CAROUSEL + 1 }, (_, n) => id(n));
    expect(read(sections, many.slice(1)).ok).toBe(true);
    for (const carousel of [many, ["x"], {}, null]) {
      expect(read(sections, carousel).ok).toBe(false);
    }
  });
});

describe("validateFeatured", () => {
  it("tells which products the admin took out", () => {
    const raw = JSON.stringify({ before: [ID, OTHER], after: [THIRD, ID] });
    expect(data(validateFeatured(raw))).toEqual({
      order: [THIRD, ID],
      removed: [OTHER],
    });
  });

  it("refuses anything that is not a list of products", () => {
    for (const raw of ["", "null", "[]", '{"before":[],"after":["x"]}']) {
      expect(validateFeatured(raw).ok).toBe(false);
    }
  });
});

describe("validateTicker", () => {
  const messages = JSON.stringify([{ text: " عرض " }, { text: "  " }]);

  it("drops empty lines", () => {
    expect(data(validateTicker({ enabled: "on", messages }))).toEqual({
      enabled: true,
      messages: ["عرض"],
    });
  });

  it("allows no messages only while the strip is off", () => {
    expect(validateTicker({ enabled: "on", messages: "[]" }).ok).toBe(false);
    expect(validateTicker({ enabled: null, messages: "[]" }).ok).toBe(true);
  });
});

describe("validateGames", () => {
  const read = (list: unknown) =>
    validateGames(JSON.stringify(list), () => "a1b2");
  const game = { key: "", label: "فري فاير", match: "Free Fire", words: "" };

  it("keeps the links of saved games and makes one for a new game", () => {
    const { list } = data(
      read([{ ...game, key: "ff" }, game, game, { ...game, match: "فري" }]),
    );
    expect(list.map(({ key }) => key)).toEqual([
      "ff",
      "free-fire",
      "free-fire-a1b2",
      "game",
    ]);
  });

  it("splits names at Arabic and English commas", () => {
    const { list } = data(read([{ ...game, match: "ps5، ps4 , ps5,," }]));
    expect(list[0].match).toEqual(["ps5", "ps4"]);
  });

  it("refuses a name that would be found in every product", () => {
    expect(read([{ ...game, match: "" }]).ok).toBe(false);
    expect(read([{ ...game, match: "،" }]).ok).toBe(false);
    expect(read([{ ...game, match: "ps5, a" }]).ok).toBe(false);
  });

  it("refuses two games with one link", () => {
    expect(
      read([
        { ...game, key: "ff" },
        { ...game, key: "ff" },
      ]).ok,
    ).toBe(false);
  });
});

describe("validateFooter", () => {
  const input = {
    slogan: "اشحن. العب.",
    highlight: "العب.",
    promises: JSON.stringify([
      { icon: "bolt", text: "تسليم سريع" },
      { icon: "star", text: "" },
    ]),
  };

  it("drops promises left empty", () => {
    expect(data(validateFooter(input))).toMatchObject({
      highlight: "العب.",
      promises: [{ icon: "bolt", text: "تسليم سريع" }],
      showCurrencies: false,
    });
  });

  it("wants the yellow word to be part of the slogan", () => {
    expect(validateFooter({ ...input, highlight: "اربح" }).ok).toBe(false);
    expect(data(validateFooter({ ...input, slogan: "" })).highlight).toBe("");
  });
});

describe("validateContact", () => {
  it.each([
    ["+966 51 234 5678", "966512345678"],
    ["00201001234567", "201001234567"],
    ["٩٦٦٥١٢٣٤٥٦٧٨", "966512345678"],
    ["\u200e+966-51-234-5678\u202c", "966512345678"],
    // The 0 is only for calls inside the country.
    ["+20 010 1234 5678", "201012345678"],
    ["+966 (0)51 234 5678", "966512345678"],
    ["00971 050 123 4567", "971501234567"],
    // Here it is part of the number.
    ["+39 06 1234 5678", "390612345678"],
    ["", ""],
  ])("reads the number %s", (whatsapp, expected) => {
    expect(data(validateContact({ whatsapp })).whatsapp).toBe(expected);
  });

  it("refuses a number without its country code, or that is no number", () => {
    for (const whatsapp of [
      "0512345678",
      "12345",
      "966512345678x",
      "+966 00000000",
    ]) {
      expect(validateContact({ whatsapp }).ok).toBe(false);
    }
  });

  it("refuses an address that would change the link", () => {
    for (const email of ["me", "a@b", "a?bcc=c@example.com", "a b@c.com"]) {
      expect(validateContact({ email }).ok).toBe(false);
    }
    expect(data(validateContact({ email: " Help@Example.com " })).email).toBe(
      "help@example.com",
    );
  });
});

describe("socialLink", () => {
  it("takes the name of an account or its link", () => {
    const link = "https://www.instagram.com/my.store";
    expect(socialLink("instagram", "@my.store")).toBe(link);
    expect(socialLink("instagram", "my.store")).toBe(link);
    expect(socialLink("instagram", "www.instagram.com/my.store")).toBe(link);
    expect(socialLink("instagram", "http://www.instagram.com/my.store")).toBe(
      link,
    );
    expect(socialLink("youtube", "https://youtu.be/abc")).toBe(
      "https://youtu.be/abc",
    );
    expect(socialLink("x", "")).toBe("");
  });

  it.each([
    "https://example.com/my.store",
    "https://instagram.com.example.com/a",
    "https://notinstagram.com/a",
    "https://instagram.com@example.com/a",
    "https://instagram.com/",
    "javascript:alert(1)//instagram.com/a",
    "my store",
  ])("refuses %s", (value) => {
    expect(() => socialLink("instagram", value)).toThrow();
  });
});

describe("validatePage", () => {
  it("publishes a page only when it has a text", () => {
    const page = {
      title: "سياسة الاسترجاع",
      body: " \r\n ",
      published: "true",
    };
    expect(validatePage(page).ok).toBe(false);
    expect(data(validatePage({ ...page, published: "false" }))).toEqual({
      title: "سياسة الاسترجاع",
      body: "",
      published: false,
    });
  });
});
