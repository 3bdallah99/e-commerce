import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { ContactView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "التواصل" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ContactView />
    </Suspense>
  );
}
