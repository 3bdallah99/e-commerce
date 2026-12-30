import Link from "next/link";
import { signOutAction } from "@/features/accounts/actions";
import { getStoreSettings } from "@/features/appearance/queries";
import { StoreMark } from "@/features/brand/logo";
import { ArrowBackIcon } from "@/features/catalog/icons";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { AdminNav } from "./admin-nav";
import { resolveAdminPageAccess } from "./auth";

export function AdminLoading() {
  return (
    <SkeletonContainer label="جارٍ التحميل…" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-44" />
          <SkeletonBlock className="h-4 w-64 max-w-full" />
        </div>
        <SkeletonBlock className="h-10 w-32 rounded-lg" />
      </div>

      <div className="adm-card flex flex-wrap items-center gap-2.5 p-3">
        <SkeletonBlock className="h-10 flex-1 min-w-44 rounded-lg" />
        <SkeletonBlock className="h-10 w-24 rounded-lg" />
        <SkeletonBlock className="h-10 w-24 rounded-lg" />
      </div>

      <div className="space-y-3">
        {["r1", "r2", "r3", "r4"].map((key) => (
          <div
            key={key}
            className="adm-card flex flex-wrap items-center justify-between gap-4 p-4"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <SkeletonBlock className="h-12 w-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-2/3" />
                <SkeletonBlock className="h-3.5 w-1/3" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SkeletonBlock className="h-6 w-20 rounded-md" />
              <SkeletonBlock className="h-9 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonContainer>
  );
}

/** Matches AdminShell on initial /admin loads so the sidebar does not jump in. */
export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b border-bone/12 bg-ink-2 md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-e md:border-b-0">
        <div className="flex h-full flex-wrap items-center gap-x-2 gap-y-2 px-3 py-2.5 md:flex-col md:flex-nowrap md:items-stretch md:gap-2 md:p-4">
          <div className="flex items-center gap-2.5 md:mb-4 md:px-2">
            <SkeletonBlock className="h-8 w-8 shrink-0 rounded-lg" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-4 w-20" />
              <SkeletonBlock className="h-3 w-12" />
            </div>
          </div>
          <div className="flex gap-2 md:flex-col md:gap-1.5">
            {["n1", "n2", "n3", "n4"].map((key) => (
              <SkeletonBlock
                key={key}
                className="h-10 w-20 rounded-lg md:w-full"
              />
            ))}
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <div className="mx-auto max-w-6xl">
          <AdminLoading />
        </div>
      </main>
    </div>
  );
}

function ForbiddenNotice({ email }: { email: string }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="adm-card space-y-4 p-7 text-center">
        <h1 className="text-xl font-bold">هذه الصفحة لإدارة المتجر فقط</h1>
        <p className="text-sm leading-relaxed text-bone/70">
          أنت مسجّل الدخول بالحساب{" "}
          <bdi dir="ltr" className="font-bold text-lilac">
            {email}
          </bdi>{" "}
          وهو حساب عميل لا يملك صلاحية الإدارة.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/account" className="adm-btn-primary">
            الذهاب إلى حسابي
          </Link>
          <Link href="/" className="adm-btn">
            العودة إلى المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}

/**
 * The menu around every dashboard page. Pages still check for an admin
 * themselves: a layout is not rendered again when moving between them.
 */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  const [access, { identity }] = await Promise.all([
    resolveAdminPageAccess(),
    getStoreSettings(),
  ]);
  if (access.kind === "forbidden") {
    return <ForbiddenNotice email={access.userEmail} />;
  }

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b border-bone/12 bg-ink-2 md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-e md:border-b-0">
        <div className="flex h-full flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2.5 md:flex-col md:flex-nowrap md:items-stretch md:gap-1 md:p-4">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 md:mb-5 md:px-2"
          >
            <StoreMark
              logoUrl={identity.logoUrl}
              className="h-8 max-w-20 shrink-0"
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold">
                {identity.name}
              </span>
              <span className="block text-xs text-bone/60">الإدارة</span>
            </span>
          </Link>

          <AdminNav />

          <div className="ms-auto flex items-center gap-1 md:ms-0 md:mt-auto md:flex-col md:items-stretch">
            <Link
              href="/"
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-bone/75 hover:bg-ink-3 hover:text-bone"
            >
              <ArrowBackIcon className="h-4 w-4" />
              <span>المتجر</span>
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-start text-sm text-bone/75 hover:bg-ink-3 hover:text-hot"
              >
                خروج
              </button>
            </form>
            <p
              dir="ltr"
              className="hidden truncate px-3 pt-2 text-end text-xs text-bone/50 md:block"
            >
              {access.session.user.email}
            </p>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
