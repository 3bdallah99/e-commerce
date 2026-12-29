"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import type { AdminMutationState } from "./action-result";

const INITIAL_STATE: AdminMutationState = {};

export function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="adm-card space-y-4 p-5">
      <div>
        <h2 className="font-bold">{title}</h2>
        {hint && <p className="adm-hint mt-1">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function TextField({
  name,
  label,
  hint,
  ltr = false,
  ...input
}: {
  name: string;
  label: string;
  hint?: string;
  ltr?: boolean;
} & Omit<React.ComponentProps<"input">, "name" | "id" | "className">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="adm-label">
        {label}
        {input.required && <span className="text-hot"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        dir={ltr ? "ltr" : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="adm-input text-start"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="adm-hint mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  ...input
}: {
  name: string;
  label: string;
  hint?: string;
} & Omit<React.ComponentProps<"textarea">, "name" | "id" | "className">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="adm-label">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={3}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="adm-input leading-relaxed"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="adm-hint mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  ...input
}: {
  name?: string;
  label: string;
  hint?: string;
} & Omit<React.ComponentProps<"input">, "name" | "type" | "className">) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        className="mt-1 h-4 w-4 shrink-0 accent-brand"
        {...input}
      />
      <span>
        {label}
        {hint && <span className="adm-hint block">{hint}</span>}
      </span>
    </label>
  );
}

/** The state shared by the pages that edit a product or a category. */
export function useEditorForm(
  action: (
    state: AdminMutationState,
    formData: FormData,
  ) => Promise<AdminMutationState>,
  onCreated?: () => void,
) {
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  const awaitingResult = useRef(false);

  useEffect(() => {
    awaitingResult.current = false;
    if (state.ok) setDirty(false);
  }, [state]);

  // Creating something leads straight to its own page, so this page only
  // learns that it worked by being hidden while it waits for an answer.
  useLayoutEffect(
    () => () => {
      if (awaitingResult.current) onCreated?.();
    },
    [onCreated],
  );

  // Warns before a closed tab or a reload throws the work away.
  useEffect(() => {
    if (!dirty || isPending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, isPending]);

  return {
    state,
    isPending,
    dirty,
    markDirty,
    formProps: {
      action: formAction,
      onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
        awaitingResult.current = true;
        submitWithoutReset(formAction)(event);
      },
      onChange: markDirty,
      onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => {
        // Enter in a text box would save half-written work.
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      },
    },
  };
}

/** What the last save did. A refusal stays until the next save. */
export function SaveMessage({
  state,
  dirty,
}: {
  state: AdminMutationState;
  dirty: boolean;
}) {
  if (!state.message || (state.ok && dirty)) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`text-sm font-semibold ${state.ok ? "text-ok" : "text-hot"}`}
    >
      {state.message}
    </p>
  );
}

/**
 * Next.js keeps a page's state after leaving it. A form for something new uses
 * `round` as its key, so it starts over once something was created with it.
 */
export function useStartOver() {
  const [round, setRound] = useState(0);
  const startOver = useCallback(() => setRound((current) => current + 1), []);
  return { round, startOver };
}
