import { redirect } from "next/navigation";
import { type AuthSession, getServerSession, isAdminRole } from "@/lib/auth";

export class AdminForbiddenError extends Error {
  constructor() {
    super("Admin role required");
  }
}

/**
 * Enforces admin role inside every Server Action and admin query.
 * Never rely on layout/page checks alone.
 */
export async function requireAdminSession(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session || !isAdminRole(session.user.role)) {
    throw new AdminForbiddenError();
  }
  return session;
}

/**
 * Resolves viewer state for `/admin`: redirects unauthenticated visitors to
 * `/sign-in?next=/admin`, and returns `{ kind: "forbidden" }` for non-admin
 * signed-in accounts so they see a clear Arabic 403 notice instead of a loop.
 */
export async function resolveAdminPageAccess(): Promise<
  | { kind: "forbidden"; userEmail: string }
  | { kind: "authorized"; session: AuthSession }
> {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in?next=/admin");
  }
  if (!isAdminRole(session.user.role)) {
    return { kind: "forbidden", userEmail: session.user.email };
  }
  return { kind: "authorized", session };
}
