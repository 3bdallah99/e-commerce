/** What the store fills in by itself when a message is put in an order. */
export const AUTO_VALUES = [
  "اسم العميل",
  "رقم الطلب",
  "اسم المنتج",
  "بيانات العميل",
] as const;

export type AutoValues = Record<(typeof AUTO_VALUES)[number], string>;

/**
 * A name in braces, such as {الكود}. Only Arabic letters count, so a password
 * or a code that has braces in it is never taken for one.
 */
const PLACEHOLDER =
  /\{ *(\p{Script=Arabic}[\p{Script=Arabic}\p{M} ]{0,39}?) *\}/gu;

/** The names in a text that nobody has filled in yet, each one once. */
export function findBlanks(text: string): string[] {
  return [
    ...new Set(Array.from(text.matchAll(PLACEHOLDER), (match) => match[1])),
  ];
}

/** The names in a message that the admin fills in, not the store. */
export function findManualBlanks(body: string): string[] {
  return findBlanks(body).filter(
    (name) => !(AUTO_VALUES as readonly string[]).includes(name),
  );
}

/** True when a brace is not part of a name we know how to fill in. */
export function hasStrayBrace(body: string): boolean {
  return /[{}]/.test(body.replace(PLACEHOLDER, ""));
}

/**
 * Puts values in a message. Names without a value stay as they are. A line
 * that held nothing but an empty value goes away with it.
 */
export function fillMessage(
  body: string,
  values: Readonly<Record<string, string>>,
): string {
  const lines = body.split("\n").flatMap((line) => {
    const filled = line.replace(PLACEHOLDER, (whole, name: string) =>
      Object.hasOwn(values, name) ? values[name] : whole,
    );
    return line.trim() && !filled.trim() ? [] : [filled];
  });
  return lines.join("\n").trim();
}

/** What a customer filled in, the way it reads inside a message. */
export function answersText(
  answers: readonly { label: string; value: string }[],
): string {
  return answers.map(({ label, value }) => `${label}: ${value}`).join("\n");
}

/**
 * Adds a message after what is written already, so an order with two products
 * can have one for each. A greeting that is already there is not repeated.
 */
export function appendMessage(note: string, message: string): string {
  if (!note.trim()) return message;
  const [greeting, ...rest] = message.split("\n");
  const repeated =
    rest.length > 0 && note.trimStart().split("\n")[0].trim() === greeting;
  return `${note.trimEnd()}\n\n${repeated ? rest.join("\n") : message}`;
}

export type NoteLine = {
  text: string;
  /** Set for a line such as "الكود: AB12", which customers copy a part of. */
  copy?: { label: string; value: string };
};

/** Splits what the admin wrote into lines and finds what is worth copying. */
export function splitNote(note: string): NoteLine[] {
  return note.split("\n").map((text) => {
    const match = /^([^:]{1,60}):\s+(\S.*)$/.exec(text.trim());
    // A code, an email or a password. A sentence in Arabic is not copied.
    return match && !/\p{Script=Arabic}/u.test(match[2])
      ? { text, copy: { label: match[1], value: match[2].trim() } }
      : { text };
  });
}
