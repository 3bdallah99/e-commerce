"use client";

import { useId, useState } from "react";
import { BidiText } from "@/features/catalog/bidi-text";
import {
  type AutoValues,
  fillMessage,
  findManualBlanks,
} from "@/features/orders/delivery-message";
import type { AdminMessage } from "./order-settings/queries";

export type ReadyMessage = Pick<
  AdminMessage,
  "id" | "name" | "body" | "categorySlug" | "fulfillmentStatus"
>;

/** One product of the order and what the store fills in about it. */
export type MessageTarget = {
  itemId: string;
  productName: string;
  categorySlug: string;
  /** Handed over for a while, so it needs an end date. */
  isRental: boolean;
  values: AutoValues;
};

/** A message whose blanks are being filled in. */
export type OpenMessage = { message: ReadyMessage; target: MessageTarget };

/**
 * Ready messages for each product in an order. One that has blanks, such as a
 * code, asks for them first. `onPick` gets the finished text. While a message
 * is `open`, what was typed for it is not in the order yet.
 */
export function OrderMessagePicker({
  messages,
  targets,
  open,
  onOpen,
  onPick,
}: {
  messages: readonly ReadyMessage[];
  targets: readonly MessageTarget[];
  open: OpenMessage | null;
  onOpen: (open: OpenMessage | null) => void;
  onPick: (
    itemId: string,
    text: string,
    status: ReadyMessage["fulfillmentStatus"],
  ) => void;
}) {
  const id = useId();
  const [typed, setTyped] = useState<Record<string, string>>({});

  const groups = targets
    .map((target) => ({
      target,
      messages: messages.filter(
        ({ categorySlug }) =>
          !categorySlug || categorySlug === target.categorySlug,
      ),
    }))
    .filter((group) => group.messages.length > 0);
  // An open one stays, or it could be neither finished nor cancelled.
  if (groups.length === 0 && !open) return null;

  function choose(message: ReadyMessage, target: MessageTarget) {
    setTyped({});
    if (findManualBlanks(message.body).length > 0) {
      onOpen({ message, target });
      return;
    }
    onOpen(null);
    onPick(
      target.itemId,
      fillMessage(message.body, target.values),
      message.fulfillmentStatus,
    );
  }

  function finish() {
    if (!open) return;
    // Blanks left empty stay in the text, and the order can't be saved yet.
    const written = Object.fromEntries(
      Object.entries(typed)
        .map(([name, value]) => [name, value.trim()])
        .filter(([, value]) => value),
    );
    onPick(
      open.target.itemId,
      fillMessage(open.message.body, { ...open.target.values, ...written }),
      open.message.fulfillmentStatus,
    );
    onOpen(null);
    setTyped({});
  }

  return (
    <div className="space-y-3 rounded-lg border border-bone/15 bg-ink/50 p-4">
      <p className="text-sm font-bold">رسائل جاهزة</p>
      {groups.map(({ target, messages: offered }) => (
        <div key={target.itemId} className="space-y-1.5">
          {targets.length > 1 && (
            <p className="text-xs text-bone/65">
              <BidiText text={target.productName} />
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {offered.map((message) => (
              <button
                key={message.id}
                type="button"
                aria-pressed={
                  open?.message.id === message.id &&
                  open.target.itemId === target.itemId
                }
                onClick={() => choose(message, target)}
                className="adm-btn"
              >
                {message.name}
              </button>
            ))}
          </div>
        </div>
      ))}

      {open && (
        <fieldset className="space-y-3 border-t border-bone/12 pt-3">
          <legend className="sr-only">خانات رسالة {open.message.name}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {findManualBlanks(open.message.body).map((name, index) => (
              <div key={name}>
                <label htmlFor={`${id}-${name}`} className="adm-label">
                  {name}
                </label>
                <input
                  id={`${id}-${name}`}
                  // biome-ignore lint/a11y/noAutofocus: it opens when the admin asks to type here
                  autoFocus={index === 0}
                  dir="auto"
                  autoComplete="off"
                  spellCheck={false}
                  value={typed[name] ?? ""}
                  onChange={(event) =>
                    setTyped({ ...typed, [name]: event.target.value })
                  }
                  onKeyDown={(event) => {
                    // Enter would send the whole form, half written.
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    finish();
                  }}
                  className="adm-input"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={finish} className="adm-btn-primary">
              ضعها في الرسالة
            </button>
            <button
              type="button"
              onClick={() => onOpen(null)}
              className="adm-btn"
            >
              إلغاء
            </button>
          </div>
        </fieldset>
      )}
    </div>
  );
}
