import type { ProductField } from "@/features/catalog/field-answers";
import { FieldControl } from "@/features/catalog/field-control";

/** What the customer will be asked at checkout, shown under the preview. */
export function PreviewFields({ fields }: { fields: ProductField[] }) {
  if (fields.length === 0) return null;
  return (
    <section
      aria-labelledby="preview-fields-heading"
      className="mx-auto max-w-7xl px-3.5 pb-10 sm:px-6 lg:px-8"
    >
      <div className="panel max-w-2xl space-y-4 p-5">
        <h2
          id="preview-fields-heading"
          className="font-display text-xl text-tag"
        >
          ما سيملؤه العميل عند إتمام الطلب
        </h2>
        {fields.map((field) => (
          <FieldControl key={field.id} field={field} />
        ))}
      </div>
    </section>
  );
}
