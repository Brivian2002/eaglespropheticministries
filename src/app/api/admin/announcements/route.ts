import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { createAdminAnnouncement, deleteAdminAnnouncement, listAdminAnnouncements, updateAdminAnnouncement } from "@/lib/admin-db";
import { parseAnnouncementInput } from "@/lib/admin-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const announcements = await listAdminAnnouncements();
    return NextResponse.json({ announcements }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The announcement store is temporarily unavailable." },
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
  const parsed = parseAnnouncementInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const announcement = await createAdminAnnouncement(parsed.input);
    return NextResponse.json({ announcement }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The announcement could not be saved. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid announcement id." }, { status: 400, headers: noStoreHeaders() });
  }
  const parsed = parseAnnouncementInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const announcement = await updateAdminAnnouncement(id, parsed.input);
    if (!announcement) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ announcement }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The announcement could not be updated. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid announcement id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminAnnouncement(id);
    if (!deleted) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The announcement could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
