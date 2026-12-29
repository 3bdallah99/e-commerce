import { ArrowUpIcon } from "@/features/catalog/icons";

/** Moves one row of a list a place earlier or later, straight away. */
export function MoveButtons({
  action,
  slug,
  name,
  first,
  last,
}: {
  action: (formData: FormData) => Promise<void>;
  slug: string;
  name: string;
  first: boolean;
  last: boolean;
}) {
  return (
    <form action={action} className="flex shrink-0">
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        name="direction"
        value="up"
        disabled={first}
        aria-label={`نقل ${name} إلى أعلى`}
        title="نقل إلى أعلى"
        className="adm-icon-btn"
      >
        <ArrowUpIcon className="h-4 w-4" />
      </button>
      <button
        type="submit"
        name="direction"
        value="down"
        disabled={last}
        aria-label={`نقل ${name} إلى أسفل`}
        title="نقل إلى أسفل"
        className="adm-icon-btn"
      >
        <ArrowUpIcon className="h-4 w-4 rotate-180" />
      </button>
    </form>
  );
}
