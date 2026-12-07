import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { parsePostInput } from "@/lib/admin-input";
import { deleteBloggerAdminPost, listBloggerAdminPosts, updateBloggerAdminPost } from "@/lib/blogger-cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return { "Cache-Control": "no-store, private, max-age=0", "X-Robots-Tag": "noindex, nofollow, noarchive" };
}

const BLOGGER_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!BLOGGER_ID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid Blogger post id." }, { status: 400, headers: noStoreHeaders() });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }
  const parsed = parsePostInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const existing = await listBloggerAdminPosts();
    const current = existing.find((post) => post.id === id);
    if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404, headers: noStoreHeaders() });
    if (existing.some((post) => post.id !== id && post.slug === parsed.input.slug)) {
      return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409, headers: noStoreHeaders() });
    }
    const post = await updateBloggerAdminPost(id, parsed.input);
    return NextResponse.json({ post }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be updated in Blogger. Please check its connection and try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!BLOGGER_ID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid Blogger post id." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const existing = await listBloggerAdminPosts();
    if (!existing.some((post) => post.id === id)) {
      return NextResponse.json({ error: "Post not found." }, { status: 404, headers: noStoreHeaders() });
    }
    await deleteBloggerAdminPost(id);
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be deleted from Blogger. Please check its connection and try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
