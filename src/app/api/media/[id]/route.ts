import { NextRequest } from "next/server";
import { getAdminMediaData } from "@/lib/admin-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publicly serves admin-uploaded images referenced by posts and event flyers. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const media = await getAdminMediaData(id);
    if (!media) {
      return new Response("Not found", { status: 404 });
    }
    return new Response(new Uint8Array(media.data), {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Content-Length": String(media.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Media is temporarily unavailable", { status: 503 });
  }
}
