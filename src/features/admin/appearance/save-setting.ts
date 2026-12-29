import { updateTag } from "next/cache";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { APPEARANCE_TAG } from "@/features/appearance/queries";
import type {
  SettingsKey,
  StoreSettings,
} from "@/features/appearance/settings";
import { type AdminMutationState, toActionError } from "../action-result";
import { requireAdminSession } from "../auth";
import type { Checked } from "../input";

export const SAVED: AdminMutationState = {
  ok: true,
  message: "تم الحفظ، والتعديلات ظاهرة الآن في المتجر.",
};

/** Writes one part of the settings. The caller checks permission and values. */
export async function store<Key extends SettingsKey>(
  client: Pick<typeof db, "insert">,
  key: Key,
  value: StoreSettings[Key],
) {
  await client
    .insert(storeSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: storeSettings.key,
      set: { value, updatedAt: new Date() },
    });
}

/** Saves one part of the settings, if the caller is an admin and it is valid. */
export async function saveSetting<Key extends SettingsKey>(
  key: Key,
  read: () => Checked<StoreSettings[Key]>,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();
    const parsed = read();
    if (!parsed.ok) return { ok: false, message: parsed.error };
    await store(db, key, parsed.data);
  } catch (error) {
    return toActionError(error);
  }
  updateTag(APPEARANCE_TAG);
  return SAVED;
}
