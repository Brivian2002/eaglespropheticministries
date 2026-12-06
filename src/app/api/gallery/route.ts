import { NextResponse } from "next/server";
import { listVisibleAdminGallery } from "@/lib/admin-db";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public feed of dashboard-managed gallery photos, grouped by album client-side. */
export async function GET() {
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ images: [], albums: [] });
  }
  try {
    const rows = await listVisibleAdminGallery(200);
    const images = rows.map((row) => ({
      id: row.id,
      album: row.album,
      url: row.image_url,
      caption: row.caption,
      alt: row.alt_text || row.caption || "Ministry photograph",
      featured: row.featured,
    }));
    const albums = Array.from(new Set(images.map((image) => image.album)));
    return NextResponse.json(
      { images, albums },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ images: [], albums: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
