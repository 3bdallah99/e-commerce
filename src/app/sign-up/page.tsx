import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignUpForm } from "@/features/accounts/auth-forms";
import { sanitizeRedirectPath } from "@/features/accounts/validation";
import { getServerSession } from "@/lib/auth";
import { UiverseLoader } from "@/lib/uiverse-loader";

export const metadata: Metadata = {
  title: "إنشاء حساب جديد",
  description: "أنشئ حساباً في بلاي فولت لحفظ طلباتك الرقمية عبر جميع أجهزتك.",
};

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, params] = await Promise.all([
    getServerSession(),
    searchParams,
  ]);
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = sanitizeRedirectPath(rawNext, "/account");

  if (session) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-16">
      <SignUpForm nextPath={nextPath} />
    </div>
  );
}

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main>
      <Suspense fallback={<UiverseLoader label="جارٍ تجهيز إنشاء الحساب…" />}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
