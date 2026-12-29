import { directContacts } from "@/features/appearance/contact";
import { RichTextView } from "@/features/catalog/rich-text-view";
import { CopyButton } from "./copy-button";

/** Where to send the money, for an order that waits for payment. */
export function TransferCard({
  instructions,
  amount,
  baseAmount,
  orderNumber,
  whatsapp,
}: {
  instructions: string;
  /** The amount saved on the order, already formatted. */
  amount: string;
  /** The same in SAR, saved with the order. Null when the order is in SAR. */
  baseAmount: string | null;
  orderNumber: string;
  /** The store's own number; may be empty. */
  whatsapp: string;
}) {
  const [chat] = directContacts(
    { whatsapp, phone: "", email: "", hours: "", social: {} },
    `حوّلت مبلغ الطلب ${orderNumber} (${amount}). هذه صورة الإيصال:`,
  );

  return (
    <section className="panel panel-raised space-y-4 border-tag/45 p-5 sm:p-6">
      <h2 className="font-display text-2xl text-tag">ادفع بالتحويل</h2>

      <dl className="flex flex-wrap gap-3">
        <div className="rounded-xl border-2 border-bone/15 bg-ink px-4 py-3">
          <dt className="text-[11px] text-bone/55">المبلغ المطلوب</dt>
          <dd className="font-display text-xl text-bone">{amount}</dd>
        </div>
        {baseAmount && (
          <div className="rounded-xl border-2 border-bone/15 bg-ink px-4 py-3">
            <dt className="text-[11px] text-bone/55">
              أو ما يعادله بالريال السعودي
            </dt>
            <dd className="font-display text-xl text-bone">{baseAmount}</dd>
          </div>
        )}
        <div className="rounded-xl border-2 border-bone/15 bg-ink px-4 py-3">
          <dt className="text-[11px] text-bone/55">اكتب في ملاحظة التحويل</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <bdi dir="ltr" className="font-mono text-base font-bold text-lilac">
              {orderNumber}
            </bdi>
            <CopyButton value={orderNumber} />
          </dd>
        </div>
      </dl>

      <RichTextView text={instructions} />

      <p className="text-xs leading-relaxed text-bone/70">
        {baseAmount
          ? "حوّل أحد المبلغين كاملاً، حسب عملة الحساب الذي تحوّل إليه."
          : "حوّل المبلغ كاملاً كما هو مكتوب."}{" "}
        يتغيّر هذا الطلب إلى «مؤكد ومدفوع» بعد أن نتأكد من وصول المبلغ، ثم نبدأ
        التنفيذ.
      </p>

      {chat && (
        <a
          href={chat.href}
          target="_blank"
          rel="noreferrer"
          className="btn-primary min-h-12 px-5 py-3 text-lg"
        >
          أرسل الإيصال على واتساب
        </a>
      )}
    </section>
  );
}
