import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
      <div className="w-full rounded-3xl border border-white/10 bg-[#12141e] p-8 text-center shadow-2xl sm:p-12">
        <p className="font-mono text-sm font-bold text-blue-400">404</p>
        <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
          العرض أو الصفحة المطلوبة غير متوفرة
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          ربما انتهى هذا العرض أو تغيّر رابط الصفحة. استكشف أحدث باقات الشحن
          والألعاب والحسابات في المتجر.
        </p>
        <div className="mt-7">
          <Link
            href="/"
            className="inline-block rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-500"
          >
            استكشف المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}
