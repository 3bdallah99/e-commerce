import Link from "next/link";
import { SERVICE_LABELS, SERVICE_TYPES } from "./categories";
import { BoltIcon, ShieldCheckIcon, StoreEmblemIcon } from "./icons";

const SUPPORTED_CURRENCIES_AR = [
  "الريال السعودي",
  "الجنيه المصري",
  "الدرهم الإماراتي",
  "الدولار الأمريكي",
  "اليورو",
  "الجنيه الإسترليني",
];

export function StoreFooter() {
  return (
    <footer className="mt-24 border-t border-white/[0.07] bg-[#06070b]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-3">
              <StoreEmblemIcon className="h-9 w-9 shrink-0" />
              <div>
                <p className="text-base font-extrabold text-white">بلاي فولت</p>
                <p className="text-xs text-slate-400">
                  المنصة الرقمية لشحن الألعاب وتأجير الحسابات
                </p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              وجهتك الموثوقة لشحن عملات فورتنايت وأشهر الألعاب التنافسية، وشراء
              الألعاب الرقمية الكاملة، واستئجار الحسابات النادرة ومكتبات الألعاب
              بتسليم رقمي فوري.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="text-xs font-bold tracking-wide text-slate-200">
              أقسام المتجر
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/#catalog"
                  className="transition-colors hover:text-white"
                >
                  جميع العروض والباقات
                </Link>
              </li>
              {SERVICE_TYPES.map((service) => (
                <li key={service}>
                  <Link
                    href={`/?service=${service}#catalog`}
                    className="transition-colors hover:text-white"
                  >
                    {SERVICE_LABELS[service]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 md:col-span-4">
            <h2 className="text-xs font-bold tracking-wide text-slate-200">
              ضمانات التسليم والدفع
            </h2>
            <div className="space-y-2.5 text-xs text-slate-400">
              <p className="flex items-center gap-2.5">
                <BoltIcon className="h-4 w-4 shrink-0 text-blue-400" />
                <span>تسليم رقمي فوري للأكواد والحسابات وعمليات الشحن</span>
              </p>
              <p className="flex items-center gap-2.5">
                <ShieldCheckIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>شحن رسمي آمن وضمان كامل طوال مدة تأجير الحساب</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUPPORTED_CURRENCIES_AR.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-slate-500">
          <p>© 2026 بلاي فولت للخدمات الرقمية والألعاب. جميع الحقوق محفوظة.</p>
          <p>تسليم رقمي على مدار الساعة</p>
        </div>
      </div>
    </footer>
  );
}
