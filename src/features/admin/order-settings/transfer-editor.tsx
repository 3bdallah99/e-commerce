"use client";

import type { Transfer } from "@/features/appearance/settings";
import { EditorLayout } from "../appearance/editor-layout";
import { CheckboxField, Section, useEditorForm } from "../editor-form";
import { DescriptionEditor } from "../product-editor/description-editor";
import { saveTransferAdminAction } from "./actions";
import { MAX } from "./limits";

export function TransferEditor({ transfer }: { transfer: Transfer }) {
  const form = useEditorForm(saveTransferAdminAction);
  return (
    <EditorLayout
      form={form}
      aside={
        <Section title="كيف يتم؟">
          <ol className="adm-hint list-decimal space-y-1 ps-4">
            <li>يؤكد العميل طلبه، فيرى المبلغ وتعليماتك في صفحة الطلب.</li>
            <li>يصلك المبلغ، فتفتح الطلب وتكتب رقم العملية وتؤكد الاستلام.</li>
            <li>يصبح الطلب جاهزاً للتنفيذ.</li>
          </ol>
        </Section>
      }
    >
      <Section title="الدفع بالتحويل">
        <CheckboxField
          // Follows what is saved, also when this page was kept in memory.
          key={String(transfer.enabled)}
          name="enabled"
          label="قبول الدفع بالتحويل"
          hint="عند إيقافه تختفي التعليمات من صفحات الطلبات، ويمكنك تأكيد ما وصلك من قبل."
          defaultChecked={transfer.enabled}
        />
        <DescriptionEditor
          key={transfer.instructions}
          name="instructions"
          label="تعليمات التحويل"
          initial={transfer.instructions}
          maxLength={MAX.instructions}
          rows={10}
          placeholder={
            "**البنك:** اسم البنك\n**اسم الحساب:** اسم صاحب الحساب\n**رقم الحساب:** اكتبه هنا\n\nبعد التحويل أرسل صورة الإيصال مع رقم الطلب."
          }
          onChange={form.markDirty}
        />
        <p className="adm-hint">
          يظهر المبلغ ورقم الطلب للعميل تلقائياً فوق هذا النص. راجع رقم الحساب
          جيداً، ولا تكتب كلمات مرور أو رموز تحقق.
        </p>
      </Section>
    </EditorLayout>
  );
}
