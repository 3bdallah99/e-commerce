import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AdminDashboardSkeleton,
  AdminDashboardView,
} from "@/features/admin/admin-dashboard-view";

export const metadata: Metadata = {
  title: "لوحة الإدارة",
  description:
    "لوحة إدارة بلاي فولت للمنتجات والمخزون وشحن المعرّفات وتأجير الحسابات.",
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main>
      <Suspense fallback={<AdminDashboardSkeleton />}>
        <AdminDashboardView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
