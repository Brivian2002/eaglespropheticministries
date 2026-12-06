import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { createAdminVideo, deleteAdminVideo, listAdminVideos, updateAdminVideo } from "@/lib/admin-db";
import { parseVideoInput } from "@/lib/admin-input";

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
    const videos = await listAdminVideos();
    return NextResponse.json({ videos }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The video store is temporarily unavailable." },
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
  const parsed = parseVideoInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const video = await createAdminVideo(parsed.input);
    return NextResponse.json({ video }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The video could not be saved. Please try again." },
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
    return NextResponse.json({ error: "Invalid video id." }, { status: 400, headers: noStoreHeaders() });
  }
  const parsed = parseVideoInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const video = await updateAdminVideo(id, parsed.input);
    if (!video) {
      return NextResponse.json({ error: "Video not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ video }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The video could not be updated. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid video id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminVideo(id);
    if (!deleted) {
      return NextResponse.json({ error: "Video not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The video could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
