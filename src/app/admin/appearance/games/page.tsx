import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { GamesView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "أزرار الألعاب" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <GamesView />
    </Suspense>
  );
}
