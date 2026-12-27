import Link from "next/link";
import { BrandLogo } from "@/features/brand/logo";
import { SERVICE_LABELS, SERVICE_TYPES } from "./categories";
import { BoltIcon, ShieldCheckIcon } from "./icons";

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
    <footer className="mt-20">
      {/* Big wall slogan on a torn purple band */}
      <div className="torn-bottom bg-brand pt-10 pb-14">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <p
            dir="ltr"
            className="font-spray text-[11px] tracking-[0.35em] text-bone/70"
          >
            PLAYVAULT · SINCE 2026
          </p>
          <p className="font-display text-4xl leading-tight text-bone sm:text-6xl">
            اشحن. <span className="text-tag">العب.</span> كرّر.
          </p>
        </div>
      </div>

      <div className="bg-ink-2">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-5">
              <Link href="/" className="group inline-block">
                <BrandLogo />
              </Link>
              <p className="max-w-md text-sm leading-relaxed text-bone/65">
                متجرنا لشحن عملات الألعاب، وشراء الألعاب الرقمية، وتأجير
                الحسابات. كل شيء يُسلَّم رقمياً وبسعر واضح بعملتك.
              </p>
            </div>

            <div className="space-y-3 md:col-span-3">
              <h2 className="font-display text-xl text-tag">الأقسام</h2>
              <ul className="space-y-2 text-sm text-bone/75">
                <li>
                  <Link
                    href="/#catalog"
                    className="transition-colors hover:text-lilac"
                  >
                    كل العروض والباقات
                  </Link>
                </li>
                {SERVICE_TYPES.map((service) => (
                  <li key={service}>
                    <Link
                      href={`/?service=${service}#catalog`}
                      className="transition-colors hover:text-lilac"
                    >
                      {SERVICE_LABELS[service]}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/orders"
                    className="font-semibold text-tag transition-colors hover:text-lilac"
                  >
                    متابعة الطلبات الرقمية
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-4 md:col-span-4">
              <h2 className="font-display text-xl text-tag">وعودنا</h2>
              <div className="space-y-2.5 text-sm text-bone/75">
                <p className="flex items-center gap-2.5">
                  <BoltIcon className="h-4 w-4 shrink-0 text-lilac" />
                  <span>تسليم رقمي فوري للأكواد والحسابات والشحن</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <ShieldCheckIcon className="h-4 w-4 shrink-0 text-ok" />
                  <span>ضمان كامل طوال مدة تأجير الحساب</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUPPORTED_CURRENCIES_AR.map((label) => (
                  <span
                    key={label}
                    className="rounded border-2 border-bone/20 px-2 py-0.5 text-[11px] text-bone/80"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="stitch-t mt-10 flex flex-wrap items-center justify-between gap-3 pt-5 text-xs text-bone/50">
            <p>© 2026 بلاي فولت. جميع الحقوق محفوظة.</p>
            <p>صُنع للاعبين، بيد لاعبين</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
