import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { io } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  // Sign-in and sign-up go through our server actions, which limit attempts.
  // These paths would let a script go around that limit.
  disabledPaths: ["/sign-in/email", "/sign-up/email"],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false,
      },
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "admin";
}

export async function getServerSession(): Promise<AuthSession | null> {
  // Better Auth looks at the clock, which is only allowed for a real request.
  await io();
  return auth.api.getSession({
    headers: await headers(),
  });
}
