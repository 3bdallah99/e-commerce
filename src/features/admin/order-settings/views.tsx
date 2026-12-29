import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowBackIcon, PlusIcon } from "@/features/catalog/icons";
import { FULFILLMENT_STATUS_CONFIG } from "@/features/orders/status";
import { getSettingsForAdmin } from "../appearance/queries";
import { resolveAdminPageAccess } from "../auth";
import { listCategories } from "../category-queries";
import { ConfirmButton } from "../confirm-button";
import type { RawSearchParams } from "../list-controls";
import { MoveButtons } from "../move-buttons";
import { deleteMessageAdminAction, moveMessageAdminAction } from "./actions";
import { DetailsEditor } from "./details-editor";
import { MessageEditor, NewMessageEditor } from "./message-editor";
import { getDeliveryMessage, listDeliveryMessages } from "./queries";
import { OrderTabs } from "./tabs";
import { TransferEditor } from "./transfer-editor";

const LIST = "/admin/orders/messages";

export async function DetailsView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { checkout } = await getSettingsForAdmin();
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">بيانات العميل</h1>
      <OrderTabs />
      <DetailsEditor settings={checkout} />
    </>
  );
}

export async function TransferView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const { transfer } = await getSettingsForAdmin();
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">الدفع بالتحويل</h1>
      <OrderTabs />
      <TransferEditor transfer={transfer} />
    </>
  );
}

export async function MessagesView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  const messages = await listDeliveryMessages();

  return (
    <>
      <h1 className="mb-4 text-xl font-bold">رسائل التسليم</h1>
      <OrderTabs />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="adm-hint max-w-xl">
          نصوص جاهزة تختارها داخل الطلب بدل كتابتها كل مرة، وتظهر هناك بهذا
          الترتيب.
        </p>
        <Link href={`${LIST}/new`} className="adm-btn-primary">
          <PlusIcon className="h-4 w-4" />
          <span>إضافة رسالة</span>
        </Link>
      </div>

      {messages.length === 0 ? (
        <div className="adm-card p-8 text-center text-sm text-bone/70">
          لا توجد رسائل بعد.
        </div>
      ) : (
        <ul className="adm-card divide-y divide-bone/8 overflow-hidden">
          {messages.map((message, index) => (
            <li
              key={message.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm"
            >
              <MoveButtons
                action={moveMessageAdminAction}
                slug={message.id}
                name={message.name}
                first={index === 0}
                last={index === messages.length - 1}
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`${LIST}/${message.id}`}
                  className="block truncate font-semibold hover:text-lilac"
                >
                  {message.name}
                </Link>
                <span className="text-xs text-bone/60">
                  {message.categoryName ?? "كل الأقسام"} •{" "}
                  {FULFILLMENT_STATUS_CONFIG[message.fulfillmentStatus].badge}
                </span>
              </div>
              <Link
                href={`${LIST}/${message.id}`}
                aria-label={`تعديل ${message.name}`}
                className="adm-btn"
              >
                تعديل
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MessageHeader({ title }: { title: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <Link href={LIST} className="adm-btn">
        <ArrowBackIcon className="h-4 w-4" />
        <span>رسائل التسليم</span>
      </Link>
      <h1 className="min-w-0 text-xl font-bold">{title}</h1>
    </div>
  );
}

async function listMessageCategories() {
  const categories = await listCategories();
  return categories.map(({ slug, name }) => ({ slug, name }));
}

export async function NewMessageView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;
  return (
    <>
      <MessageHeader title="رسالة جديدة" />
      <NewMessageEditor categories={await listMessageCategories()} />
    </>
  );
}

export async function EditMessageView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [message, categories] = await Promise.all([
    getDeliveryMessage(id),
    listMessageCategories(),
  ]);
  if (!message) notFound();

  return (
    <>
      <MessageHeader title={message.name} />
      {query.saved && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm font-semibold text-ok"
        >
          تمت إضافة الرسالة، وستجدها داخل الطلبات.
        </p>
      )}

      <MessageEditor
        key={message.id}
        message={message}
        categories={categories}
      />

      <form
        action={deleteMessageAdminAction}
        className="mt-6 border-t border-bone/12 pt-5"
      >
        <input type="hidden" name="id" value={message.id} />
        <ConfirmButton
          label="حذف الرسالة"
          question="لا يمكن التراجع. الطلبات السابقة لا تتأثر."
          confirmLabel="نعم، احذفها"
        />
      </form>
    </>
  );
}
