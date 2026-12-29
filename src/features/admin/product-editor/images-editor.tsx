"use client";

import { useId, useState } from "react";
import { ArrowForwardIcon, TrashIcon } from "@/features/catalog/icons";
import { MAX_PRODUCT_IMAGES } from "@/features/catalog/product-images";
import { uploadImage } from "./upload-image";

const ACCEPT = "image/png,image/jpeg,image/webp,image/avif";

export function UploadButton({
  label,
  multiple = false,
  busy,
  onFiles,
}: {
  label: string;
  multiple?: boolean;
  busy: boolean;
  onFiles: (files: File[]) => void;
}) {
  const id = useId();
  return (
    <>
      <input
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        disabled={busy}
        className="peer sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Lets the same file be chosen again after it was removed.
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
      <label
        htmlFor={id}
        className={`adm-btn peer-focus-visible:outline-2 peer-focus-visible:outline-lilac ${busy ? "opacity-50" : ""}`}
      >
        {busy ? "جارٍ الرفع…" : label}
      </label>
    </>
  );
}

/** The product's photos (the first is the main one) and its wide banner. */
export function ImagesEditor({
  initialImages,
  initialBanner,
  onBusyChange,
  onChange,
}: {
  initialImages: readonly string[];
  initialBanner: string | null;
  /** Saving waits until uploads are done. */
  onBusyChange: (busy: boolean) => void;
  onChange: () => void;
}) {
  const [images, setImages] = useState<string[]>(() => [...initialImages]);
  const [banner, setBanner] = useState(initialBanner);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function upload(
    files: File[],
    onUploaded: (url: string) => void,
    notice?: string,
  ) {
    setBusy(true);
    onBusyChange(true);
    const problems = notice ? [notice] : [];
    // One at a time, so the photos keep the order they were chosen in.
    for (const file of files) {
      const result = await uploadImage(file);
      if ("error" in result) problems.push(result.error);
      else onUploaded(result.url);
    }
    setErrors(problems);
    setBusy(false);
    onBusyChange(false);
    onChange();
  }

  function addImages(files: File[]) {
    const room = MAX_PRODUCT_IMAGES - images.length;
    const leftOut = files.length - room;
    upload(
      files.slice(0, room),
      (url) => setImages((current) => [...current, url]),
      leftOut > 0
        ? `لم تُرفع كل الصور التي اخترتها (بقي منها ${leftOut})، فالحد الأقصى ${MAX_PRODUCT_IMAGES} صور لكل منتج.`
        : undefined,
    );
  }

  function move(from: number, to: number) {
    setImages((current) => {
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
    onChange();
  }

  return (
    <div className="space-y-5">
      <input type="hidden" name="imageUrl" value={images[0] ?? ""} />
      <input
        type="hidden"
        name="extraImages"
        value={JSON.stringify(images.slice(1))}
      />
      <input type="hidden" name="bannerUrl" value={banner ?? ""} />

      <div className="space-y-3">
        {images.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((url, index) => (
              <li
                key={url}
                className="overflow-hidden rounded-lg border border-bone/15 bg-ink"
              >
                <div className="relative aspect-[3/4]">
                  {/* biome-ignore lint/performance/noImgElement: preview of an uploaded file */}
                  <img
                    src={url}
                    alt={`صورة المنتج ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {index === 0 && (
                    <span className="adm-tag absolute top-1.5 start-1.5 bg-brand text-bone">
                      الرئيسية
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`تقديم الصورة ${index + 1}`}
                    title="تقديم"
                    className="adm-icon-btn"
                  >
                    <ArrowForwardIcon className="h-4 w-4 rotate-180" />
                  </button>
                  <button
                    type="button"
                    disabled={index === images.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`تأخير الصورة ${index + 1}`}
                    title="تأخير"
                    className="adm-icon-btn"
                  >
                    <ArrowForwardIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImages((current) =>
                        current.filter((_, position) => position !== index),
                      );
                      onChange();
                    }}
                    aria-label={`حذف الصورة ${index + 1}`}
                    title="حذف"
                    className="adm-icon-btn hover:!text-hot"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => move(index, 0)}
                    className="min-h-9 w-full cursor-pointer border-t border-bone/10 text-xs font-semibold text-lilac hover:bg-ink-3"
                  >
                    اجعلها الرئيسية
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {images.length < MAX_PRODUCT_IMAGES && (
            <UploadButton
              label="رفع صور من الجهاز"
              multiple
              busy={busy}
              onFiles={addImages}
            />
          )}
          <p className="adm-hint">
            حتى {MAX_PRODUCT_IMAGES} صور، PNG أو JPG أو WebP. الصورة الطولية
            (3:4) هي الأنسب.
          </p>
        </div>
      </div>

      <div className="space-y-3 border-t border-bone/10 pt-4">
        <p className="adm-label !mb-0">لافتة عريضة للواجهة (اختيارية)</p>
        <p className="adm-hint">
          تظهر بدل الصورة الرئيسية في أعلى الصفحة الرئيسية إذا كان المنتج مميّزاً.
          الأنسب 16:9.
        </p>
        {banner && (
          // biome-ignore lint/performance/noImgElement: preview of an uploaded file
          <img
            src={banner}
            alt="لافتة المنتج"
            className="aspect-video w-full max-w-sm rounded-lg object-cover"
          />
        )}
        <div className="flex gap-2">
          <UploadButton
            label={banner ? "تغيير اللافتة" : "رفع لافتة"}
            busy={busy}
            onFiles={(files) => upload(files.slice(0, 1), setBanner)}
          />
          {banner && (
            <button
              type="button"
              onClick={() => {
                setBanner(null);
                onChange();
              }}
              className="adm-btn"
            >
              حذف اللافتة
            </button>
          )}
        </div>
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-hot">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
