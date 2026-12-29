import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="adm-card mx-auto max-w-md space-y-4 p-7 text-center">
      <h1 className="text-lg font-bold">لم نعثر على ما تبحث عنه</h1>
      <Link href="/admin" className="adm-btn-primary">
        العودة إلى الطلبات
      </Link>
    </div>
  );
}
