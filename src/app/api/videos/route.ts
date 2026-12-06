import { NextResponse } from "next/server";
import { listVisibleAdminVideos } from "@/lib/admin-db";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public feed of dashboard-managed ministry videos. */
export async function GET() {
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ videos: [] });
  }
  try {
    const rows = await listVisibleAdminVideos(50);
    const videos = rows.map((row) => ({
      id: row.id,
      videoId: row.youtube_id,
      title: row.title,
      description: row.description,
      thumbnail: row.thumbnail ?? `https://i.ytimg.com/vi/${row.youtube_id}/hqdefault.jpg`,
      category: row.category,
      featured: row.featured,
      url: `https://www.youtube.com/watch?v=${row.youtube_id}`,
      publishedAt: row.created_at.toISOString(),
    }));
    return NextResponse.json(
      { videos },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ videos: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
