import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, isAdminConfigured, verifyAdminSessionToken } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

/** Session probe used by admin pages to render login state. */
export async function GET() {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  const role = verifyAdminSessionToken(token);
  const authenticated = isAdminConfigured() && role !== null;
  return NextResponse.json({ authenticated, role: authenticated ? role : null }, { headers: noStoreHeaders() });
}
