"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";
import { APPEARANCE_TAG } from "@/features/appearance/queries";
import { SOCIAL_KEYS } from "@/features/appearance/settings";
import { type AdminMutationState, toActionError } from "../action-result";
import { requireAdminSession } from "../auth";
import { SAVED, saveSetting, store } from "./save-setting";
import {
  validateContact,
  validateFeatured,
  validateFooter,
  validateGames,
  validateHome,
  validateIdentity,
  validateTicker,
} from "./validation";

export async function saveIdentityAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("identity", () =>
    validateIdentity({
      name: formData.get("name"),
      latinName: formData.get("latinName"),
      headline: formData.get("headline"),
      description: formData.get("description"),
      palette: formData.get("palette"),
      logoUrl: formData.get("logoUrl"),
      iconUrl: formData.get("iconUrl"),
      showName: formData.get("showName"),
      shareImageUrl: formData.get("shareImageUrl"),
    }),
  );
}

export async function saveTickerAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("ticker", () =>
    validateTicker({
      enabled: formData.get("enabled"),
      messages: formData.get("messages"),
    }),
  );
}

export async function saveGamesAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("games", () =>
    validateGames(formData.get("games"), () => randomBytes(2).toString("hex")),
  );
}

export async function saveFooterAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("footer", () =>
    validateFooter({
      slogan: formData.get("slogan"),
      highlight: formData.get("highlight"),
      latinLine: formData.get("latinLine"),
      about: formData.get("about"),
      promisesTitle: formData.get("promisesTitle"),
      promises: formData.get("promises"),
      showCurrencies: formData.get("showCurrencies"),
      closing: formData.get("closing"),
    }),
  );
}

export async function saveContactAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("contact", () =>
    validateContact({
      whatsapp: formData.get("whatsapp"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      hours: formData.get("hours"),
      ...Object.fromEntries(SOCIAL_KEYS.map((key) => [key, formData.get(key)])),
    }),
  );
}

/** Saves the parts of the home page and which products come first on it. */
export async function saveHomeAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();
    const home = validateHome({
      sections: formData.get("sections"),
      carousel: formData.get("carousel"),
      searchHint: formData.get("searchHint"),
    });
    if (!home.ok) return { ok: false, message: home.error };
    const featured = validateFeatured(formData.get("featured"));
    if (!featured.ok) return { ok: false, message: featured.error };

    await db.transaction(async (tx) => {
      await store(tx, "home", home.data);
      const { order, removed } = featured.data;
      if (removed.length > 0) {
        await tx
          .update(products)
          .set({ featured: false })
          .where(inArray(products.id, removed));
      }
      for (const [featuredPosition, id] of order.entries()) {
        await tx
          .update(products)
          .set({ featured: true, featuredPosition })
          // One archived in the meantime stays out of the store.
          .where(and(eq(products.id, id), isNull(products.archivedAt)));
      }
    });
  } catch (error) {
    return toActionError(error);
  }
  updateTag(APPEARANCE_TAG);
  return SAVED;
}
