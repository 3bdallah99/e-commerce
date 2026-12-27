import { type FormEvent, startTransition } from "react";

/**
 * React empties a form after its action runs, even when the action reports an
 * error. Use this as `onSubmit`, next to `action`, to keep what was entered.
 */
export function submitWithoutReset(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}
