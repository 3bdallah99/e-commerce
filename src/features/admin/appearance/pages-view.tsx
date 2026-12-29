import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowBackIcon, PlusIcon } from "@/features/catalog/icons";
import { resolveAdminPageAccess } from "../auth";
import { ConfirmButton } from "../confirm-button";
import type { RawSearchParams } from "../list-controls";
import { MoveButtons } from "../move-buttons";
import {
  deleteStorePageAdminAction,
  moveStorePageAdminAction,
} from "./page-actions";
import { NewStorePageEditor, StorePageEditor } from "./page-editor";
import { type AdminStorePage, getStorePage, listStorePages } from "./queries";

const LIST = "/admin/appearance/pages";

function StatusTag({ page }: { page: AdminStorePage }) {
  if (page.published) {
    return <span className="adm-tag bg-ok/15 text-ok">منشورة</span>;
  }
  return (
    <span className="adm-tag bg-bone/10 text-bone/80">
      {page.body.trim() ? "مخفية" : "فارغة"}
    </span>
  );
}

export async function StorePagesView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const pages = await listStorePages();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="adm-hint max-w-xl">
          صفحات تكتبها بنفسك مثل سياسة الاسترجاع. المنشور منها تظهر روابطه في
          آخر كل صفحة بهذا الترتيب.
        </p>
        <Link href={`${LIST}/new`} className="adm-btn-primary">
          <PlusIcon className="h-4 w-4" />
          <span>إضافة صفحة</span>
        </Link>
      </div>

      {pages.length === 0 ? (
        <div className="adm-card p-8 text-center text-sm text-bone/70">
          لا توجد صفحات بعد.
        </div>
      ) : (
        <ul className="adm-card divide-y divide-bone/8 overflow-hidden">
          {pages.map((page, index) => (
            <li
              key={page.slug}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm"
            >
              <MoveButtons
                action={moveStorePageAdminAction}
                slug={page.slug}
                name={page.title}
                first={index === 0}
                last={index === pages.length - 1}
              />
              <Link
                href={`${LIST}/${page.slug}`}
                className="min-w-0 flex-1 truncate font-semibold hover:text-lilac"
              >
                {page.title}
              </Link>
              <StatusTag page={page} />
              <Link
                href={`${LIST}/${page.slug}`}
                aria-label={`تعديل ${page.title}`}
                className="adm-btn"
              >
                تعديل
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function BackLink() {
  return (
    <Link href={LIST} className="adm-btn">
      <ArrowBackIcon className="h-4 w-4" />
      <span>الصفحات</span>
    </Link>
  );
}

export async function NewStorePageView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <BackLink />
        <h2 className="text-lg font-bold">صفحة جديدة</h2>
      </div>
      <NewStorePageEditor />
    </>
  );
}

export async function EditStorePageView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const page = await getStorePage(slug);
  if (!page) notFound();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <BackLink />
        <h2 className="min-w-0 text-lg font-bold">{page.title}</h2>
        <StatusTag page={page} />
        {page.published && (
          <Link
            href={`/pages/${page.slug}`}
            className="text-sm font-bold text-lilac hover:underline"
          >
            عرضها في المتجر
          </Link>
        )}
      </div>

      {query.saved && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm font-semibold text-ok"
        >
          تمت إضافة الصفحة.
        </p>
      )}

      <StorePageEditor key={page.slug} page={page} />

      <form
        action={deleteStorePageAdminAction}
        className="mt-6 border-t border-bone/12 pt-5"
      >
        <input type="hidden" name="slug" value={page.slug} />
        <ConfirmButton
          label="حذف الصفحة"
          question="سيُحذف نصها نهائياً ولا يمكن التراجع."
          confirmLabel="نعم، احذفها"
        />
      </form>
    </>
  );
}
