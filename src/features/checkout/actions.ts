"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { CART_COOKIE_NAME, parseCartCookie } from "@/features/cart/cart-cookie";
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
  values?: CheckoutInputFields;
};

class InsufficientStockError extends Error {
  constructor(public readonly productName?: string) {
    super("Insufficient stock");
  }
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
  const [activeRows, pricing, session] = await Promise.all([
    db
      .select({
        id: products.id,
        serviceType: products.serviceType,
      })
      .from(products)
      .where(and(eq(products.active, true), inArray(products.id, productIds))),
    getVisitorPricing(),
    getServerSession(),
  ]);

  if (activeRows.length !== entries.length) {
    return {
      formError:
        "أحد العروض في سلتك لم يعد متوفراً. يرجى مراجعة السلة وتحديثها أولاً.",
    };
  }

  const requiresPlayerAccount = activeRows.some(
    (row) => row.serviceType === "topup",
  );

  const validation = validateCheckoutInput(
    {
      customerName: formData.get("customerName"),
      customerEmail: formData.get("customerEmail"),
      customerPhone: formData.get("customerPhone"),
      playerAccountId: formData.get("playerAccountId"),
      customerNotes: formData.get("customerNotes"),
    },
    { requiresPlayerAccount },
  );

  if (!validation.ok) {
    return {
      formError: validation.formError,
      fieldErrors: validation.fieldErrors,
      values: validation.values,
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
      const snapshottedLines: Array<{
        productId: string;
        productSlug: string;
        productName: string;
        serviceType: string;
        platform: string;
        deliveryLabel: string;
        rentalDuration: string | null;
        imageUrl: string | null;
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
          playerAccountId: validation.data.playerAccountId,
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
