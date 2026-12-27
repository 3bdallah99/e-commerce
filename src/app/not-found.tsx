import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
      <div className="panel panel-raised tape-lilac w-full p-8 text-center sm:p-12">
        <span
          dir="ltr"
          className="stamp bg-tag px-3 font-spray text-xl tracking-wider text-ink"
        >
          404
        </span>
        <h1 className="mt-4 font-display text-2xl text-bone sm:text-4xl">
          <span className="marker">العرض أو الصفحة المطلوبة غير متوفرة</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-bone/70">
          ربما انتهى هذا العرض أو تغيّر رابط الصفحة. استكشف أحدث باقات الشحن
          والألعاب والحسابات في المتجر.
        </p>
        <div className="mt-7">
          <Link href="/" className="btn-primary min-h-12 px-7 py-3 text-lg">
            استكشف المتجر
          </Link>
        </div>
      </div>
    </main>
  );
}
