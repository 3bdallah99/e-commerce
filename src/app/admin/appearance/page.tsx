import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { IdentityView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "شكل المتجر" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <IdentityView />
    </Suspense>
  );
}
