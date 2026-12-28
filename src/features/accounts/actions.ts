"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { orders } from "@/db/schema";
import {
  ORDER_TOKENS_COOKIE,
  validateOrderLookupInput,
} from "@/features/orders/access";
import {
  allowOrderLookup,
  refundOrderLookup,
} from "@/features/orders/lookup-limit";
import { auth, getServerSession, isAdminRole } from "@/lib/auth";
import {
  allowAttempt,
  clearAttempts,
  getClientIp,
  TOO_MANY_ATTEMPTS,
} from "@/lib/rate-limit";
import { validateSignInInput, validateSignUpInput } from "./validation";

export type SignInActionState = {
  error?: string;
  email?: string;
};

export type SignUpActionState = {
  formError?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
  values?: {
    name?: string;
    email?: string;
  };
};

export type ClaimOrderActionState = {
  ok?: boolean;
  message?: string;
};

function mapAuthErrorToArabic(
  error: unknown,
  kind: "signin" | "signup",
): string {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "").toLowerCase()
      : "";

  if (
    message.includes("already exists") ||
    message.includes("user_already_exists") ||
    message.includes("duplicate")
  ) {
    return "هذا البريد الإلكتروني مسجّل بالفعل. يمكنك تسجيل الدخول مباشرة.";
  }

  if (
    message.includes("invalid email or password") ||
    message.includes("invalid password") ||
    message.includes("credential") ||
    kind === "signin"
  ) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }

  return "تعذّر إتمام العملية حالياً. يرجى التحقق من البيانات والمحاولة مرة أخرى.";
}

export async function signInAction(
  _prevState: SignInActionState,
  formData: FormData,
): Promise<SignInActionState> {
  const rawEmail = String(formData.get("email") ?? "").trim();
  const parsed = validateSignInInput({
    email: rawEmail,
    password: formData.get("password"),
    next: formData.get("next"),
  });

  if (!parsed.ok) {
    return {
      error: parsed.error,
      email: rawEmail,
    };
  }

  const allowed = await allowAttempt([
    { name: "sign-in:ip", subject: await getClientIp(), max: 50 },
    { name: "sign-in:email", subject: parsed.email, max: 10 },
  ]);
  if (!allowed) return { error: TOO_MANY_ATTEMPTS, email: parsed.email };

  let destination = parsed.nextPath;

  try {
    const response = await auth.api.signInEmail({
      body: {
        email: parsed.email,
        password: parsed.password,
      },
      headers: await headers(),
    });

    if (
      destination === "/account" &&
      isAdminRole((response.user as { role?: string }).role)
    ) {
      destination = "/admin";
    }
  } catch (error) {
    return {
      error: mapAuthErrorToArabic(error, "signin"),
      email: parsed.email,
    };
  }

  await clearAttempts("sign-in:email", parsed.email);
  redirect(destination);
}

export async function signUpAction(
  _prevState: SignUpActionState,
  formData: FormData,
): Promise<SignUpActionState> {
  const rawName = String(formData.get("name") ?? "").trim();
  const rawEmail = String(formData.get("email") ?? "").trim();

  const parsed = validateSignUpInput({
    name: rawName,
    email: rawEmail,
    password: formData.get("password"),
    next: formData.get("next"),
  });

  if (!parsed.ok) {
    return {
      fieldErrors: parsed.fieldErrors,
      values: { name: rawName, email: rawEmail },
    };
  }

  const allowed = await allowAttempt([
    { name: "sign-up:ip", subject: await getClientIp(), max: 20 },
  ]);
  if (!allowed) {
    return {
      formError: TOO_MANY_ATTEMPTS,
      values: { name: parsed.name, email: parsed.email },
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: parsed.name,
        email: parsed.email,
        password: parsed.password,
      },
      headers: await headers(),
    });
  } catch (error) {
    return {
      formError: mapAuthErrorToArabic(error, "signup"),
      values: { name: parsed.name, email: parsed.email },
    };
  }

  redirect(parsed.nextPath);
}

export async function signOutAction() {
  try {
    await auth.api.signOut({
      headers: await headers(),
    });
  } catch {
    // Ignore already-expired session errors on sign-out.
  }
  // Otherwise the next person on this device could still open the orders.
  (await cookies()).delete(ORDER_TOKENS_COOKIE);
  redirect("/");
}

export async function claimGuestOrderAction(
  _prevState: ClaimOrderActionState,
  formData: FormData,
): Promise<ClaimOrderActionState> {
  const session = await getServerSession();
  if (!session) {
    return {
      ok: false,
      message: "يرجى تسجيل الدخول أولاً لربط الطلب بحسابك.",
    };
  }

  const validated = validateOrderLookupInput(
    formData.get("orderNumber"),
    formData.get("customerEmail"),
  );
  if (!validated.ok) {
    return { ok: false, message: validated.error };
  }
  if (!(await allowOrderLookup(validated))) {
    return { ok: false, message: TOO_MANY_ATTEMPTS };
  }

  const [orderRow] = await db
    .select({
      id: orders.id,
      userId: orders.userId,
      customerEmail: orders.customerEmail,
    })
    .from(orders)
    .where(eq(orders.orderNumber, validated.orderNumber))
    .limit(1);

  if (
    !orderRow ||
    orderRow.customerEmail.toLowerCase() !== validated.customerEmail
  ) {
    return {
      ok: false,
      message: "لم نعثر على طلب يطابق رقم المرجع والبريد الإلكتروني المدخلين.",
    };
  }

  if (orderRow.userId === session.user.id) {
    return {
      ok: true,
      message: "هذا الطلب مرتبط بحسابك بالفعل.",
    };
  }

  if (orderRow.userId && orderRow.userId !== session.user.id) {
    return {
      ok: false,
      message: "هذا الطلب مرتبط بحساب آخر بالفعل.",
    };
  }

  await refundOrderLookup(validated);

  await db
    .update(orders)
    .set({ userId: session.user.id })
    .where(and(eq(orders.id, orderRow.id), isNull(orders.userId)));

  revalidatePath("/account");
  revalidatePath(`/orders/${orderRow.id}`);
  return {
    ok: true,
    message: "تم ربط الطلب بحسابك بنجاح وسيظهر الآن عبر جميع أجهزتك.",
  };
}
