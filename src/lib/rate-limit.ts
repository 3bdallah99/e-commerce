import { createHash } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export const TOO_MANY_ATTEMPTS = "محاولات كثيرة. انتظر 15 دقيقة ثم حاول مجدداً.";

export const WINDOW_MS = 15 * 60 * 1000;

export type Limit = {
  /** What is counted, such as `sign-in:email`. */
  name: string;
  /** Who is counted. Skipped when unknown. */
  subject: string | null;
  max: number;
};

export function toKey({ name, subject }: Pick<Limit, "name" | "subject">) {
  return createHash("sha256").update(`${name}:${subject}`).digest("hex");
}

/**
 * Checks each limit in order, stopping as soon as one is used up so a blocked
 * earlier limit (such as an IP address) cannot use up later ones (such as an email).
 */
export async function checkLimits(
  limits: readonly Limit[],
  record: (key: string, cap: number) => Promise<number>,
): Promise<boolean> {
  for (const limit of limits) {
    if (!limit.subject) continue;
    const attempts = await record(toKey(limit), limit.max + 1);
    if (attempts > limit.max) return false;
  }
  return true;
}

/** Records one attempt against each limit. False when any of them is used up. */
export async function allowAttempt(limits: readonly Limit[]): Promise<boolean> {
  const now = new Date();
  const nowIso = now.toISOString();
  const resetAt = new Date(now.getTime() + WINDOW_MS);
  if (Math.random() < 0.05) {
    await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
  }

  return checkLimits(limits, async (key, cap) => {
    // One statement, so attempts sent at the same moment are all counted and
    // expired windows reset atomically without letting attempts grow unbounded.
    const [row] = await db
      .insert(rateLimits)
      .values({ key, attempts: 1, resetAt })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          attempts: sql`case when ${rateLimits.resetAt} <= ${nowIso}::timestamptz then 1 else least(${rateLimits.attempts} + 1, ${cap}) end`,
          resetAt: sql`case when ${rateLimits.resetAt} <= ${nowIso}::timestamptz then excluded.reset_at else ${rateLimits.resetAt} end`,
        },
      })
      .returning({ attempts: rateLimits.attempts });
    return row.attempts;
  });
}

/** Gives back one attempt after a check succeeds, without clearing earlier failures. */
export async function refundAttempt(name: string, subject: string) {
  await db
    .update(rateLimits)
    .set({ attempts: sql`greatest(${rateLimits.attempts} - 1, 0)` })
    .where(eq(rateLimits.key, toKey({ name, subject })));
}

/** Forgets earlier attempts, for example after a correct password. */
export async function clearAttempts(name: string, subject: string) {
  await db
    .delete(rateLimits)
    .where(eq(rateLimits.key, toKey({ name, subject })));
}

/**
 * The visitor's IP address as set by Cloudflare or Vercel, or null without them.
 * Only trustworthy behind one of them, because a browser can send any header.
 */
export async function getClientIp(): Promise<string | null> {
  const list = await headers();
  return list.get("cf-connecting-ip") ?? list.get("x-real-ip");
}
