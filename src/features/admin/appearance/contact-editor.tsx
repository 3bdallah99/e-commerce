"use client";

import { SOCIALS } from "@/features/appearance/contact";
import { type Contact, SOCIAL_KEYS } from "@/features/appearance/settings";
import { Section, TextField, useEditorForm } from "../editor-form";
import { saveContactAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";

const withPlus = (number: string) => (number ? `+${number}` : "");

function ContactFields({ contact }: { contact: Contact }) {
  return (
    <>
      <Section
        title="التواصل المباشر"
        hint="يظهر في آخر كل صفحة، وفي صفحة الطلب، وفي قائمة الجوال. ما تتركه فارغاً لا يظهر."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="whatsapp"
            label="واتساب"
            ltr
            inputMode="tel"
            maxLength={30}
            defaultValue={withPlus(contact.whatsapp)}
            placeholder="+966 51 234 5678"
            hint="برمز الدولة. الرسالة من صفحة الطلب تبدأ برقم الطلب."
          />
          <TextField
            name="phone"
            label="رقم الاتصال"
            ltr
            inputMode="tel"
            maxLength={30}
            defaultValue={withPlus(contact.phone)}
            placeholder="+966 51 234 5678"
          />
          <TextField
            name="email"
            label="البريد الإلكتروني"
            ltr
            inputMode="email"
            maxLength={MAX.email}
            defaultValue={contact.email}
            placeholder="support@example.com"
          />
          <TextField
            name="hours"
            label="أوقات الرد"
            maxLength={MAX.hours}
            defaultValue={contact.hours}
            placeholder="نرد يومياً من 10 صباحاً إلى 12 ليلاً"
          />
        </div>
      </Section>
      <Section
        title="حسابات التواصل الاجتماعي"
        hint="اكتب اسم الحساب، أو الصق رابطه."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_KEYS.map((key) => (
            <TextField
              key={key}
              name={key}
              label={SOCIALS[key].label}
              ltr
              maxLength={MAX.social}
              defaultValue={contact.social[key] ?? ""}
              placeholder={SOCIALS[key].profile}
            />
          ))}
        </div>
      </Section>
    </>
  );
}

export function ContactEditor({ contact }: { contact: Contact }) {
  const form = useEditorForm(saveContactAdminAction);
  return (
    <EditorLayout form={form}>
      {/* Shows the numbers and links the way they were saved. */}
      <ContactFields key={JSON.stringify(contact)} contact={contact} />
    </EditorLayout>
  );
}
