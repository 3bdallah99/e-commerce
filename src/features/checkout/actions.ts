"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { type OrderAnswer, orderItems, orders, products } from "@/db/schema";
import { CART_COOKIE_NAME, parseCartCookie } from "@/features/cart/cart-cookie";
import {
  checkAnswers,
  type ProductField,
} from "@/features/catalog/field-answers";
import { listProductFields } from "@/features/catalog/queries";
import {
  addOrderTokenToMap,
  generateOrderAccessToken,
  generateOrderNumber,
  hashOrderAccessToken,
  ORDER_TOKENS_COOKIE,
  parseOrderTokensCookie,
} from "@/features/orders/access";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { getServerSession } from "@/lib/auth";
import { convertFromBase } from "@/lib/money";
import {
  type CheckoutFieldErrors,
  type CheckoutInputFields,
  validateCheckoutInput,
} from "./validation";

export type CheckoutActionState = {
  formError?: string;
  fieldErrors?: CheckoutFieldErrors;
  /** Problems with a product's own questions, by field id. */
  answerErrors?: Record<string, string>;
  values?: CheckoutInputFields;
};

class InsufficientStockError extends Error {
  constructor(public readonly productName?: string) {
    super("Insufficient stock");
  }
}

class InvalidAnswersError extends Error {
  constructor(public readonly answerErrors: Record<string, string>) {
    super("Invalid product field answers");
  }
}

function collectProductAnswers(
  fieldsByProduct: ReadonlyMap<string, ProductField[]>,
  input: Record<string, unknown>,
) {
  const answersByProduct = new Map<string, OrderAnswer[]>();
  const answerErrors: Record<string, string> = {};
  for (const [productId, fields] of fieldsByProduct) {
    const { answers, errors } = checkAnswers(fields, input);
    answersByProduct.set(productId, answers);
    Object.assign(answerErrors, errors);
  }
  return { answersByProduct, answerErrors };
}

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

export async function placeOrderAction(
  _prevState: CheckoutActionState,
  formData: FormData,
): Promise<CheckoutActionState> {
  const cookieStore = await cookies();
  const entries = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);

  if (entries.length === 0) {
    return {
      formError:
        "سلة المشتريات فارغة حالياً. أضف عرضاً واحداً على الأقل قبل إتمام الطلب.",
    };
  }

  const productIds = entries.map((e) => e.productId);
  const [activeRows, fieldsByProduct, pricing, session] = await Promise.all([
    db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.active, true), inArray(products.id, productIds))),
    listProductFields(productIds),
    getVisitorPricing(),
    getServerSession(),
  ]);

  if (activeRows.length !== entries.length) {
    return {
      formError:
        "أحد العروض في سلتك لم يعد متوفراً. يرجى مراجعة السلة وتحديثها أولاً.",
    };
  }

  const validation = validateCheckoutInput({
    customerName: formData.get("customerName"),
    customerEmail: formData.get("customerEmail"),
    customerPhone: formData.get("customerPhone"),
    customerNotes: formData.get("customerNotes"),
  });

  const input = Object.fromEntries(formData);
  const { answerErrors } = collectProductAnswers(fieldsByProduct, input);

  if (!validation.ok || Object.keys(answerErrors).length > 0) {
    // The admin may have changed the questions since the page was opened.
    revalidatePath("/checkout");
    return {
      formError: "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات الموضحة أدناه.",
      fieldErrors: validation.ok ? undefined : validation.fieldErrors,
      answerErrors,
      values: validation.ok ? validation.data : validation.values,
    };
  }

  const rawAccessToken = generateOrderAccessToken();
  const accessTokenHash = hashOrderAccessToken(rawAccessToken);
  const orderNumber = generateOrderNumber();

  // Sort deterministically by productId to prevent lock-order deadlocks.
  const sortedEntries = [...entries].sort((a, b) =>
    a.productId.localeCompare(b.productId),
  );

  let createdOrderId: string;

  try {
    createdOrderId = await db.transaction(async (tx) => {
      // Re-check product fields inside the transaction in case an admin edited
      // them between the initial validation and order creation.
      const txFieldsByProduct = await listProductFields(productIds, tx);
      const {
        answersByProduct: txAnswersByProduct,
        answerErrors: txAnswerErrors,
      } = collectProductAnswers(txFieldsByProduct, input);
      if (Object.keys(txAnswerErrors).length > 0) {
        throw new InvalidAnswersError(txAnswerErrors);
      }

      const snapshottedLines: Array<{
        productId: string;
        productSlug: string;
        productName: string;
        serviceType: string;
        platform: string;
        deliveryLabel: string;
        rentalDuration: string | null;
        imageUrl: string | null;
        answers: OrderAnswer[];
        quantity: number;
        unitBaseMinor: number;
        unitPriceMinor: number;
        lineTotalMinor: number;
      }> = [];

      let subtotalBaseMinor = 0;
      let subtotalMinor = 0;

      for (const entry of sortedEntries) {
        const [decremented] = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${entry.quantity}` })
          .where(
            and(
              eq(products.id, entry.productId),
              eq(products.active, true),
              gte(products.stock, entry.quantity),
            ),
          )
          .returning({
            id: products.id,
            slug: products.slug,
            name: products.name,
            serviceType: products.serviceType,
            platform: products.platform,
            deliveryLabel: products.deliveryLabel,
            rentalDuration: products.rentalDuration,
            imageUrl: products.imageUrl,
            priceMinor: products.priceMinor,
          });

        if (!decremented) {
          throw new InsufficientStockError();
        }

        const unitBaseMinor = decremented.priceMinor;
        const unitPriceMinor = convertFromBase(unitBaseMinor, pricing.rate);
        const lineTotalMinor = unitPriceMinor * entry.quantity;

        subtotalBaseMinor += unitBaseMinor * entry.quantity;
        subtotalMinor += lineTotalMinor;

        snapshottedLines.push({
          productId: decremented.id,
          productSlug: decremented.slug,
          productName: decremented.name,
          serviceType: decremented.serviceType,
          platform: decremented.platform,
          deliveryLabel: decremented.deliveryLabel,
          rentalDuration: decremented.rentalDuration,
          imageUrl: decremented.imageUrl,
          answers: txAnswersByProduct.get(decremented.id) ?? [],
          quantity: entry.quantity,
          unitBaseMinor,
          unitPriceMinor,
          lineTotalMinor,
        });
      }

      const [insertedOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: session?.user.id ?? null,
          // Never mark paid on creation; payment must be server-verified with XPay.
          status: "pending_payment",
          customerName: validation.data.customerName,
          customerEmail: validation.data.customerEmail,
          customerPhone: validation.data.customerPhone,
          customerNotes: validation.data.customerNotes,
          currency: pricing.currency,
          exchangeRate: pricing.rate,
          subtotalBaseMinor,
          subtotalMinor,
          totalMinor: subtotalMinor,
          accessTokenHash,
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        snapshottedLines.map((line) => ({
          orderId: insertedOrder.id,
          ...line,
        })),
      );

      return insertedOrder.id;
    });
  } catch (error) {
    if (error instanceof InvalidAnswersError) {
      revalidatePath("/checkout");
      return {
        formError: "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات الموضحة أدناه.",
        answerErrors: error.answerErrors,
        values: validation.data,
      };
    }
    if (error instanceof InsufficientStockError) {
      return {
        formError:
          "عذراً، تغيّرت الكمية المتوفرة لأحد العروض أثناء إتمام الطلب. يرجى مراجعة السلة والمحاولة مرة أخرى.",
        values: validation.data,
      };
    }
    console.error("Failed to create order", error);
    return {
      formError:
        "حدث خطأ غير متوقع أثناء حفظ الطلب. لم يتم خصم أي مبلغ، يرجى المحاولة مرة أخرى.",
      values: validation.data,
    };
  }

  // Grant viewer access cookie for this browser session and clear the cart.
  const existingTokens = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const updatedTokens = addOrderTokenToMap(
    existingTokens,
    createdOrderId,
    rawAccessToken,
  );

  cookieStore.set(ORDER_TOKENS_COOKIE, JSON.stringify(updatedTokens), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
  cookieStore.delete(CART_COOKIE_NAME);
  revalidatePath("/", "layout");

  redirect(`/orders/${createdOrderId}`);
}
