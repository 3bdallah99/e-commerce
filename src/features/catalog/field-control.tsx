import { MAX_LENGTH, type ProductField } from "./field-answers";

/** One question the admin set for a product, with its label and error. */
export function FieldControl({
  field,
  error,
}: {
  field: ProductField;
  error?: string;
}) {
  const shared = {
    id: field.id,
    name: field.id,
    required: field.required,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${field.id}-error` : undefined,
  };
  const inputClass =
    "field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm";

  let control: React.ReactNode;
  switch (field.type) {
    case "select":
      control = (
        <select {...shared} defaultValue="" className={inputClass}>
          <option value="">اختر…</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
      break;
    case "long_text":
      control = (
        <textarea
          {...shared}
          dir="auto"
          rows={3}
          maxLength={MAX_LENGTH.long_text}
          className="field w-full px-4 py-2.5 text-base sm:text-sm"
        />
      );
      break;
    case "number":
      // A "number" input refuses Arabic digits, so use text with a number pad.
      control = (
        <input
          {...shared}
          type="text"
          inputMode="decimal"
          dir="ltr"
          maxLength={MAX_LENGTH.number}
          className={inputClass}
        />
      );
      break;
    case "short_text":
      control = (
        <input
          {...shared}
          type="text"
          dir="auto"
          maxLength={MAX_LENGTH.short_text}
          className={inputClass}
        />
      );
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={field.id}
        className="block text-xs font-bold text-bone/85"
      >
        {field.label}{" "}
        {field.required ? (
          <span className="text-hot">*</span>
        ) : (
          <span className="font-normal text-bone/55">(اختياري)</span>
        )}
      </label>
      {control}
      {error && (
        <p id={`${field.id}-error`} className="text-xs font-bold text-hot">
          {error}
        </p>
      )}
    </div>
  );
}
