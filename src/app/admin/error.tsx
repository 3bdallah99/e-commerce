"use client";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <div className="adm-card mx-auto mt-10 max-w-md space-y-4 p-7 text-center">
      <h1 className="text-lg font-bold">تعذّر تحميل هذه الصفحة</h1>
      <button type="button" onClick={() => retry()} className="adm-btn-primary">
        حاول مرة أخرى
      </button>
    </div>
  );
}
