import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-4xl p-8">
      <h1 className="mb-4 text-2xl font-semibold">الصفحة غير موجودة</h1>
      <Link href="/" className="underline">
        العودة إلى المتجر
      </Link>
    </main>
  );
}
