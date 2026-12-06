import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { deleteAdminEvent, updateAdminEvent } from "@/lib/admin-db";
import { parseEventInput } from "@/lib/admin-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid event id." }, { status: 400, headers: noStoreHeaders() });
  }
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
    const event = await updateAdminEvent(id, parsed.input);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ event }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The event could not be updated. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid event id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminEvent(id);
    if (!deleted) {
      return NextResponse.json({ error: "Event not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The event could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
