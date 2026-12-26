"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
      <div className="w-full rounded-3xl border border-white/10 bg-[#12141e] p-8 text-center shadow-2xl sm:p-12">
        <p className="text-xs font-bold text-rose-400">خطأ غير متوقع</p>
        <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
          حدث خطأ أثناء تحميل الصفحة
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          تعذّر إتمام الطلب في الوقت الحالي. يرجى المحاولة مرة أخرى أو العودة إلى
          المتجر.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-500"
          >
            حاول مرة أخرى
          </button>
          <Link
            href="/"
            className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold text-slate-200 transition-colors hover:border-white/30 hover:text-white"
          >
            العودة إلى المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}
