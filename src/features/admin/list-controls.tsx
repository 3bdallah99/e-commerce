import Form from "next/form";
import Link from "next/link";
import { SearchIcon } from "@/features/catalog/icons";

export type RawSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** Reads the search text and page number from the address. */
export function parseListParams(
  params: Record<string, string | string[] | undefined>,
) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const page = typeof params.page === "string" ? Number(params.page) : 1;
  return {
    q,
    page: Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1,
  };
}

export function SearchForm({
  action,
  q,
  label,
}: {
  action: string;
  q: string;
  label: string;
}) {
  return (
    <Form action={action} className="flex w-full gap-2 sm:w-auto">
      <input
        key={q}
        type="search"
        name="q"
        defaultValue={q}
        aria-label={label}
        placeholder={label}
        className="adm-input sm:w-72"
      />
      <button type="submit" aria-label="بحث" className="adm-btn shrink-0">
        <SearchIcon className="h-4 w-4" />
      </button>
    </Form>
  );
}

/** Shown instead of the filters while searching. */
export function SearchNotice({ q, href }: { q: string; href: string }) {
  return (
    <p className="mb-4 flex flex-wrap items-center gap-3 text-sm text-bone/75">
      <span>
        نتائج البحث عن «<bdi className="font-bold text-bone">{q}</bdi>»
      </span>
      <Link href={href} className="font-bold text-lilac hover:underline">
        مسح البحث
      </Link>
    </p>
  );
}

export function Pager({
  path,
  params,
  page,
  hasNext,
}: {
  path: string;
  params: Record<string, string>;
  page: number;
  hasNext: boolean;
}) {
  if (page === 1 && !hasNext) return null;
  const href = (target: number) =>
    `${path}?${new URLSearchParams({ ...params, page: String(target) })}`;

  return (
    <nav
      aria-label="صفحات القائمة"
      className="mt-4 flex items-center justify-center gap-3 text-sm"
    >
      {page > 1 && (
        <Link href={href(page - 1)} className="adm-btn">
          السابق
        </Link>
      )}
      <span className="text-bone/70">صفحة {page}</span>
      {hasNext && (
        <Link href={href(page + 1)} className="adm-btn">
          التالي
        </Link>
      )}
    </nav>
  );
}
