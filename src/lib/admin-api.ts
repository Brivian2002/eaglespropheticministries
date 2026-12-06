import "server-only";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken, type AdminRole } from "@/lib/admin-auth";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

const ROLE_RANK: Record<AdminRole, number> = { editor: 1, super: 2 };

/**
 * Returns the JSON 401/403 response when the caller lacks the required role.
 * "editor" covers content modules; "super" also covers payments and settings.
 */
export async function requireAdminApi(
  minimumRole: AdminRole = "editor",
): Promise<NextResponse | null> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  const role = verifyAdminSessionToken(token);
  if (!role) {
    return NextResponse.json(
      { error: "Administrator authentication required." },
      { status: 401, headers: noStoreHeaders() },
    );
  }
  if (ROLE_RANK[role] < ROLE_RANK[minimumRole]) {
    return NextResponse.json(
      { error: "Your role does not permit this action." },
      { status: 403, headers: noStoreHeaders() },
    );
  }
  return null;
}

/** Server-component helper: current session role, or null when signed out. */
export async function getAdminRole(): Promise<AdminRole | null> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

/** Server-component helper: any valid session (editor or super). */
export async function hasValidAdminSession(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token) !== null;
}
