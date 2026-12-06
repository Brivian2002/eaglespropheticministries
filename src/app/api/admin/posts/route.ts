import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { adminSlugExists, createAdminPost, listAdminPosts } from "@/lib/admin-db";
import { parsePostInput } from "@/lib/admin-input";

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
    const posts = await listAdminPosts();
    return NextResponse.json({ posts }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The content store is temporarily unavailable." },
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
    if (await adminSlugExists(parsed.input.slug)) {
      return NextResponse.json(
        { error: "That URL slug is already in use. Choose a different title or slug." },
        { status: 409, headers: noStoreHeaders() },
      );
    }
    const post = await createAdminPost(parsed.input);
    return NextResponse.json({ post }, { status: 201, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The post could not be saved. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
