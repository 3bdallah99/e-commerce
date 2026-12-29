import { notFound } from "next/navigation";
import { RichTextView } from "@/features/catalog/rich-text-view";
import { UiverseLoader } from "@/lib/uiverse-loader";
import { getPublishedPage } from "./queries";

export function StorePageSkeleton() {
  return <UiverseLoader label="جارٍ تحميل الصفحة…" />;
}

/** A page the admin wrote, such as the refund policy. */
export async function StorePageView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page) notFound();

  return (
    <article className="mx-auto max-w-3xl px-3.5 py-8 sm:px-6 sm:py-12">
      <h1 className="mb-7 font-display text-3xl leading-[1.3] text-bone sm:text-5xl">
        <span className="marker">{page.title}</span>
      </h1>
      <div className="panel p-5 sm:p-8">
        <RichTextView text={page.body} headings="h2" />
      </div>
    </article>
  );
}
