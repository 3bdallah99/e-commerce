import { db } from "@/db";
import { uploadedImages } from "@/db/schema";
import {
  detectImageType,
  MAX_IMAGE_BYTES,
  readLimited,
} from "@/features/catalog/product-images";
import { requireAdminSession } from "./auth";

export async function saveUploadedImage(
  request: Request,
): Promise<{ url: string } | { error: string }> {
  await requireAdminSession();

  // A form on another site cannot send this type, so it cannot upload here
  // with the admin's cookie.
  if (!request.headers.get("content-type")?.startsWith("image/")) {
    return { error: "الملف ليس صورة." };
  }

  const bytes = await readLimited(request.body, MAX_IMAGE_BYTES);
  if (!bytes) return { error: "الصورة كبيرة. الحد الأقصى 4 ميغابايت." };

  const contentType = detectImageType(bytes);
  if (!contentType) {
    return { error: "الصيغة غير مدعومة. ارفع صورة PNG أو JPG أو WebP." };
  }

  const [image] = await db
    .insert(uploadedImages)
    .values({ contentType, bytes })
    .returning({ id: uploadedImages.id });
  return { url: `/media/${image.id}` };
}
