import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import {
  createAdminGalleryImage,
  deleteAdminGalleryImage,
  listAdminGallery,
  setAdminGalleryVisibility,
} from "@/lib/admin-db";
import { parseGalleryInput } from "@/lib/admin-input";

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
    const images = await listAdminGallery();
    return NextResponse.json({ images }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The gallery store is temporarily unavailable." },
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
  const parsed = parseGalleryInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const image = await createAdminGalleryImage(parsed.input);
    return NextResponse.json({ image }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The image could not be added. Please try again." },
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
    return NextResponse.json({ error: "Invalid image id." }, { status: 400, headers: noStoreHeaders() });
  }
  if (typeof body.visible !== "boolean") {
    return NextResponse.json({ error: "A visible flag is required." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const updated = await setAdminGalleryVisibility(id, body.visible);
    if (!updated) {
      return NextResponse.json({ error: "Image not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The image could not be updated. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid image id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminGalleryImage(id);
    if (!deleted) {
      return NextResponse.json({ error: "Image not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The image could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
