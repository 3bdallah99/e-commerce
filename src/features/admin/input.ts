/** A mistake in what the admin typed, with a message for them. */
export class InvalidInput extends Error {}

export type Checked<T> = { ok: true; data: T } | { ok: false; error: string };

/** Untrusted values from a form, by name. */
export type Raw = Record<string, unknown>;

/** Turns the first mistake that `read` finds into a result with its message. */
export function checked<T>(read: () => T): Checked<T> {
  try {
    return { ok: true, data: read() };
  } catch (error) {
    if (error instanceof InvalidInput) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}

/** Too long is refused, not cut short, so no text is lost without notice. */
export function text(raw: unknown, label: string, max: number, min = 0) {
  // Forms send line breaks as "\r\n", but a text box counts each as one.
  const value =
    typeof raw === "string" ? raw.replace(/\r\n?/g, "\n").trim() : "";
  if (value.length < min) {
    const letters = min === 2 ? "حرفين" : `${min} حرفاً`;
    throw new InvalidInput(
      min === 1 ? `اكتب ${label}.` : `اكتب ${label}، ${letters} على الأقل.`,
    );
  }
  if (value.length > max) {
    throw new InvalidInput(`${label}: النص طويل. الحد الأقصى ${max} حرفاً.`);
  }
  return value;
}
