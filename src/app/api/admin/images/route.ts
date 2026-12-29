import { AdminForbiddenError } from "@/features/admin/auth";
import { saveUploadedImage } from "@/features/admin/images";

/** Takes one image as the request body and answers with its address. */
export async function POST(request: Request) {
  try {
    const result = await saveUploadedImage(request);
    return "error" in result
      ? Response.json({ error: result.error }, { status: 400 })
      : Response.json({ url: result.url }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminForbiddenError) {
      return Response.json(
        { error: "انتهت جلستك. سجّل الدخول ثم حاول مرة أخرى." },
        { status: 403 },
      );
    }
    console.error("Image upload failed", error);
    return Response.json(
      { error: "تعذّر رفع الصورة. حاول مرة أخرى." },
      { status: 500 },
    );
  }
}
