import { createHash } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export const TOO_MANY_ATTEMPTS = "محاولات كثيرة. انتظر 15 دقيقة ثم حاول مجدداً.";

const WINDOW_MS = 15 * 60 * 1000;

type Limit = {
  /** What is counted, such as `sign-in:email`. */
  name: string;
  /** Who is counted. Skipped when unknown. */
  subject: string | null;
  max: number;
};

function toKey({ name, subject }: Pick<Limit, "name" | "subject">) {
  return createHash("sha256").update(`${name}:${subject}`).digest("hex");
}

/** Records one attempt against each limit. False when any of them is used up. */
export async function allowAttempt(limits: readonly Limit[]): Promise<boolean> {
  const now = new Date();
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  let allowed = true;
  for (const limit of limits) {
    if (!limit.subject) continue;
    // One statement, so attempts sent at the same moment are all counted.
    const [row] = await db
      .insert(rateLimits)
      .values({
        key: toKey(limit),
        attempts: 1,
        resetAt: new Date(now.getTime() + WINDOW_MS),
      })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { attempts: sql`${rateLimits.attempts} + 1` },
      })
      .returning({ attempts: rateLimits.attempts });
    if (row.attempts > limit.max) allowed = false;
  }
  return allowed;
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
