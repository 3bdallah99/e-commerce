import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/features/accounts/auth-forms";
import { sanitizeRedirectPath } from "@/features/accounts/validation";
import { getStoreSettings } from "@/features/appearance/queries";
import { getServerSession, isAdminRole } from "@/lib/auth";
import { UiverseLoader } from "@/lib/uiverse-loader";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  description: "سجّل دخولك إلى المتجر لمتابعة طلباتك الرقمية وحساباتك.",
};

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, params, { identity }] = await Promise.all([
    getServerSession(),
    searchParams,
    getStoreSettings(),
  ]);
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = sanitizeRedirectPath(rawNext, "/account");

  if (session) {
    if (nextPath === "/account" && isAdminRole(session.user.role)) {
      redirect("/admin");
    }
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-16">
      <SignInForm nextPath={nextPath} storeName={identity.name} />
    </div>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main>
      <Suspense fallback={<UiverseLoader label="جارٍ تجهيز تسجيل الدخول…" />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
