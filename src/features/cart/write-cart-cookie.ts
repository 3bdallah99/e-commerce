import { cookies } from "next/headers";
import {
  CART_COOKIE_NAME,
  type CartEntry,
  serializeCartCookie,
} from "./cart-cookie";

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

/** Saves the cart in the visitor's browser. Only server actions can do this. */
export async function writeCartCookie(entries: readonly CartEntry[]) {
  const cookieStore = await cookies();
  if (entries.length === 0) {
    cookieStore.delete(CART_COOKIE_NAME);
    return;
  }

  cookieStore.set(CART_COOKIE_NAME, serializeCartCookie(entries), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}
