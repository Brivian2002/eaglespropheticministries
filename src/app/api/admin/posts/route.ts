import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { parsePostInput } from "@/lib/admin-input";
import { createBloggerAdminPost, listBloggerAdminPosts } from "@/lib/blogger-cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return { "Cache-Control": "no-store, private, max-age=0", "X-Robots-Tag": "noindex, nofollow, noarchive" };
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const posts = await listBloggerAdminPosts();
    return NextResponse.json({ posts }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "Blogger could not be reached. Check the server-side Blogger OAuth configuration and try again." },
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
  const parsed = parsePostInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const existing = await listBloggerAdminPosts();
    if (existing.some((post) => post.slug === parsed.input.slug)) {
      return NextResponse.json(
        { error: "That URL slug is already in use. Choose a different title or slug." },
        { status: 409, headers: noStoreHeaders() },
      );
    }
    const post = await createBloggerAdminPost(parsed.input);
    return NextResponse.json({ post }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be saved to Blogger. Please check its connection and try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
