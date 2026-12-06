import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { createAdminEvent, listAdminEvents } from "@/lib/admin-db";
import { parseEventInput } from "@/lib/admin-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const events = await listAdminEvents();
    return NextResponse.json({ events }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The events store is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }
  const parsed = parseEventInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const event = await createAdminEvent(parsed.input);
    return NextResponse.json({ event }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The event could not be saved. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
