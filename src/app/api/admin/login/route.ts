import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminSessionCookieOptions,
  clearLoginFailures,
  createAdminSessionToken,
  isEditorConfigured,
  isAdminConfigured,
  isLoginThrottled,
  loginThrottleKey,
  recordLoginFailure,
  resolveAdminPassword,
  type AdminRole,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export async function POST(request: NextRequest) {
  if (!isAdminConfigured() && !isEditorConfigured()) {
    return NextResponse.json(
      { error: "Admin access is not configured. Add the ADMIN_PASSWORD environment variable in Vercel." },
      { status: 503, headers: noStoreHeaders() },
    );
  }

  const throttleKey = loginThrottleKey(request);
  if (isLoginThrottled(throttleKey)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait fifteen minutes and try again." },
      { status: 429, headers: noStoreHeaders() },
    );
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStoreHeaders() });
  }
  const password = typeof body.password === "string" ? body.password : "";
  const role: AdminRole | null = resolveAdminPassword(password);

  if (!role) {
    recordLoginFailure(throttleKey);
    return NextResponse.json(
      { error: "Incorrect password." },
      { status: 401, headers: noStoreHeaders() },
    );
  }

  const session = createAdminSessionToken(role);
  if (!session) {
    return NextResponse.json(
      { error: "Admin session could not be created." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
  clearLoginFailures(throttleKey);

  const response = NextResponse.json(
    { success: true, role },
    { headers: noStoreHeaders() },
  );
  response.cookies.set(ADMIN_SESSION_COOKIE, session.token, adminSessionCookieOptions(session.expiresAt));
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
