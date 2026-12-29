import Link from "next/link";
import { Suspense } from "react";
import { hasContact } from "@/features/appearance/contact";
import { ContactLinks } from "@/features/appearance/contact-links";
import {
  getStoreSettings,
  listPublishedPages,
} from "@/features/appearance/queries";
import { Slogan } from "@/features/appearance/slogan";
import { BrandLogo } from "@/features/brand/logo";
import { getCategoryHref } from "./categories";
import { CategoryIcon } from "./category-icons";
import { listVisibleCategories } from "./queries";

const SUPPORTED_CURRENCIES_AR = [
  "الريال السعودي",
  "الجنيه المصري",
  "الدرهم الإماراتي",
  "الدولار الأمريكي",
  "اليورو",
  "الجنيه الإسترليني",
];

async function FooterCategoryLinks() {
  const categories = await listVisibleCategories();
  return categories.map(({ slug, name }) => (
    <li key={slug}>
      <Link
        href={getCategoryHref(slug)}
        className="transition-colors hover:text-lilac"
      >
        {name}
      </Link>
    </li>
  ));
}

const HEADING = "font-display text-xl text-tag";

export async function StoreFooter() {
  const [{ identity, footer, contact, year }, pages] = await Promise.all([
    getStoreSettings(),
    listPublishedPages(),
  ]);
  // Without these the other three columns share their room.
  const showInfo = hasContact(contact) || pages.length > 0;
  const showPromises = footer.promises.length > 0 || footer.showCurrencies;

  return (
    <footer className="mt-20">
      {/* Big wall slogan on a torn purple band */}
      {footer.slogan && (
        <div className="torn-bottom bg-brand pt-10 pb-14">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
            {footer.latinLine && (
              <p
                dir="ltr"
                className="font-spray text-[11px] tracking-[0.35em] text-bone/70"
              >
                {footer.latinLine}
              </p>
            )}
            <p className="font-display text-4xl leading-tight text-bone sm:text-6xl">
              <Slogan slogan={footer.slogan} highlight={footer.highlight} />
            </p>
          </div>
        </div>
      )}

      <div className="bg-ink-2">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div
            className={`grid gap-10 ${showInfo ? "md:grid-cols-2 lg:grid-cols-12" : "md:grid-cols-12"}`}
          >
            <div
              className={`space-y-4 ${showInfo ? "lg:col-span-4" : "md:col-span-5"}`}
            >
              <Link href="/" className="group inline-block max-w-full">
                <BrandLogo identity={identity} />
              </Link>
              {footer.about && (
                <p className="max-w-md whitespace-pre-line text-sm leading-relaxed text-bone/65">
                  {footer.about}
                </p>
              )}
            </div>

            <div
              className={`space-y-3 ${showInfo ? "lg:col-span-2" : "md:col-span-3"}`}
            >
              <h2 className={HEADING}>الأقسام</h2>
              <ul className="space-y-2 text-sm text-bone/75">
                <li>
                  <Link
                    href="/#catalog"
                    className="transition-colors hover:text-lilac"
                  >
                    كل العروض والباقات
                  </Link>
                </li>
                <Suspense fallback={null}>
                  <FooterCategoryLinks />
                </Suspense>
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

            {showInfo && (
              <div className="min-w-0 space-y-6 lg:col-span-3">
                {hasContact(contact) && (
                  <div className="space-y-3">
                    <h2 className={HEADING}>تواصل معنا</h2>
                    <ContactLinks contact={contact} />
                  </div>
                )}
                {pages.length > 0 && (
                  <nav aria-label="معلومات المتجر" className="space-y-3">
                    <h2 className={HEADING}>معلومات تهمّك</h2>
                    <ul className="space-y-2 text-sm text-bone/75">
                      {pages.map(({ slug, title }) => (
                        <li key={slug}>
                          <Link
                            href={`/pages/${slug}`}
                            className="transition-colors hover:text-lilac"
                          >
                            {title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
              </div>
            )}

            {showPromises && (
              <div
                className={`space-y-4 ${showInfo ? "lg:col-span-3" : "md:col-span-4"}`}
              >
                {footer.promisesTitle && (
                  <h2 className={HEADING}>{footer.promisesTitle}</h2>
                )}
                {footer.promises.length > 0 && (
                  <ul className="space-y-2.5 text-sm text-bone/75">
                    {footer.promises.map(({ icon, text }, index) => (
                      <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: two may say the same
                        key={index}
                        className="flex items-center gap-2.5"
                      >
                        <CategoryIcon
                          name={icon}
                          className={`h-4 w-4 shrink-0 ${icon === "shield" ? "text-ok" : "text-lilac"}`}
                        />
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {footer.showCurrencies && (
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
                )}
              </div>
            )}
          </div>

          <div className="stitch-t mt-10 flex flex-wrap items-center justify-between gap-3 pt-5 text-xs text-bone/50">
            <p>
              © {year} {identity.name}. جميع الحقوق محفوظة.
            </p>
            {footer.closing && <p>{footer.closing}</p>}
          </div>
        </div>
      </div>
    </footer>
  );
}
