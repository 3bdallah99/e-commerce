import { describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));

import { checkLimits, type Limit, toKey, WINDOW_MS } from "./rate-limit";

function createInMemoryRecorder() {
  const rows = new Map<string, { attempts: number; resetAt: number }>();

  const record =
    (now: number) =>
    async (key: string, cap: number): Promise<number> => {
      const existing = rows.get(key);
      if (!existing || existing.resetAt <= now) {
        rows.set(key, { attempts: 1, resetAt: now + WINDOW_MS });
        return 1;
      }
      const next = Math.min(existing.attempts + 1, cap);
      rows.set(key, { attempts: next, resetAt: existing.resetAt });
      return next;
    };

  return { rows, record };
}

describe("checkLimits", () => {
  it("skips limits whose subject is null", async () => {
    const store = createInMemoryRecorder();
    const limits: Limit[] = [
      { name: "sign-in:ip", subject: null, max: 1 },
      { name: "sign-in:email", subject: "player@example.com", max: 2 },
    ];

    expect(await checkLimits(limits, store.record(0))).toBe(true);
    expect(store.rows.size).toBe(1);
    expect(
      store.rows.get(
        toKey({ name: "sign-in:email", subject: "player@example.com" }),
      )?.attempts,
    ).toBe(1);
  });

  it("short-circuits when an earlier limit is used up so later subjects are untouched", async () => {
    const store = createInMemoryRecorder();
    const ipLimit: Limit = { name: "sign-in:ip", subject: "1.2.3.4", max: 2 };
    const emailLimit: Limit = {
      name: "sign-in:email",
      subject: "victim@example.com",
      max: 5,
    };
    const limits = [ipLimit, emailLimit];

    // Exhaust the IP limit using a different email first.
    expect(
      await checkLimits(
        [ipLimit, { name: "sign-in:email", subject: "a@example.com", max: 5 }],
        store.record(0),
      ),
    ).toBe(true);
    expect(
      await checkLimits(
        [ipLimit, { name: "sign-in:email", subject: "b@example.com", max: 5 }],
        store.record(0),
      ),
    ).toBe(true);

    // Next attempt hits the IP limit and must not increment victim@example.com.
    expect(await checkLimits(limits, store.record(0))).toBe(false);
    expect(store.rows.has(toKey(emailLimit))).toBe(false);
  });

  it("still counts earlier limits when a later limit is used up", async () => {
    const store = createInMemoryRecorder();
    const ipLimit: Limit = { name: "sign-in:ip", subject: "1.2.3.4", max: 5 };
    const emailLimit: Limit = {
      name: "sign-in:email",
      subject: "victim@example.com",
      max: 1,
    };

    expect(await checkLimits([ipLimit, emailLimit], store.record(0))).toBe(
      true,
    );
    expect(await checkLimits([ipLimit, emailLimit], store.record(0))).toBe(
      false,
    );
    expect(store.rows.get(toKey(ipLimit))?.attempts).toBe(2);
    expect(store.rows.get(toKey(emailLimit))?.attempts).toBe(2);
  });

  it("caps stored attempts at max + 1 and resets after the window expires", async () => {
    const store = createInMemoryRecorder();
    const limit: Limit = {
      name: "order-lookup:number",
      subject: "PV-1",
      max: 2,
    };

    expect(await checkLimits([limit], store.record(1000))).toBe(true);
    expect(await checkLimits([limit], store.record(1000))).toBe(true);
    expect(await checkLimits([limit], store.record(1000))).toBe(false);
    expect(await checkLimits([limit], store.record(1000))).toBe(false);
    expect(store.rows.get(toKey(limit))?.attempts).toBe(3);

    expect(await checkLimits([limit], store.record(1000 + WINDOW_MS))).toBe(
      true,
    );
    expect(store.rows.get(toKey(limit))?.attempts).toBe(1);
  });
});
