"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
      <div className="panel panel-raised tape w-full p-8 text-center sm:p-12">
        <span className="stamp bg-hot text-sm text-bone">خطأ غير متوقع</span>
        <h1 className="mt-4 font-display text-2xl text-bone sm:text-4xl">
          <span className="marker">حدث خطأ أثناء تحميل الصفحة</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-bone/70">
          تعذّر إتمام الطلب في الوقت الحالي. يرجى المحاولة مرة أخرى أو العودة إلى
          المتجر.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="btn-primary min-h-11 px-7 py-2.5 text-lg"
          >
            حاول مرة أخرى
          </button>
          <Link href="/" className="btn-ghost min-h-11 px-5 py-2.5 text-base">
            العودة إلى المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}
