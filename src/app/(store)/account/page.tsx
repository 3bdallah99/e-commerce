import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountSkeleton, AccountView } from "@/features/accounts/account-view";

export const metadata: Metadata = {
  title: "حسابي وطلباتي",
  description: "استعرض سجل طلباتك الرقمية وحالة التفعيل عبر جميع أجهزتك.",
};

export default function AccountPage() {
  return (
    <main>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountView />
      </Suspense>
    </main>
  );
}
