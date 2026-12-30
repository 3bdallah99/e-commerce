import { notFound } from "next/navigation";
import { RichTextView } from "@/features/catalog/rich-text-view";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { getPublishedPage } from "./queries";

export function StorePageSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل الصفحة…"
      className="mx-auto max-w-3xl px-3.5 py-8 sm:px-6 sm:py-12"
    >
      <SkeletonBlock className="mb-7 h-10 w-64 sm:h-12 sm:w-80" />
      <div className="panel space-y-4 p-5 sm:p-8">
        <SkeletonBlock className="h-6 w-44" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-11/12" />
        <SkeletonBlock className="h-4 w-4/5" />
        <SkeletonBlock className="mt-6 h-6 w-36" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-5/6" />
      </div>
    </SkeletonContainer>
  );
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
