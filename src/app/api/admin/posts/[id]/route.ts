import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { adminSlugExists, deleteAdminPost, updateAdminPost } from "@/lib/admin-db";
import { parsePostInput } from "@/lib/admin-input";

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
    return NextResponse.json({ error: "Invalid post id." }, { status: 400, headers: noStoreHeaders() });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }

  const parsed = parsePostInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    if (await adminSlugExists(parsed.input.slug, id)) {
      return NextResponse.json(
        { error: "That URL slug is already in use." },
        { status: 409, headers: noStoreHeaders() },
      );
    }
    const post = await updateAdminPost(id, parsed.input);
    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ post }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be updated. Please try again." },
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
    return NextResponse.json({ error: "Invalid post id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminPost(id);
    if (!deleted) {
      return NextResponse.json({ error: "Post not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
