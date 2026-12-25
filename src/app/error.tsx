"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-4xl p-8">
      <h1 className="mb-4 text-2xl font-semibold">حدث خطأ ما</h1>
      <button type="button" onClick={() => retry()} className="underline">
        حاول مرة أخرى
      </button>
    </main>
  );
}
