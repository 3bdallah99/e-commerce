import { AdminForbiddenError } from "./auth";

export type AdminMutationState = {
  ok?: boolean;
  message?: string;
};

/** True when the database refused a value that must be unique. */
function isDuplicateError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    ("code" in error && error.code === "23505") || isDuplicateError(error.cause)
  );
}

/** Turns an error in an admin action into a message for the admin. */
export function toActionError(
  error: unknown,
  duplicateMessage = "رابط المنتج مستخدم في منتج آخر. اكتب رابطاً مختلفاً.",
): AdminMutationState {
  if (error instanceof AdminForbiddenError) {
    return {
      ok: false,
      message: "غير مصرّح لك بتنفيذ هذا الإجراء الإداري.",
    };
  }
  if (isDuplicateError(error)) {
    return { ok: false, message: duplicateMessage };
  }
  console.error("Admin action failed", error);
  return {
    ok: false,
    message: "حدث خطأ أثناء الحفظ. لم يتغيّر شيء، حاول مرة أخرى.",
  };
}
