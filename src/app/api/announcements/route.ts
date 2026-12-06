import { NextResponse } from "next/server";
import { listActiveAnnouncements } from "@/lib/admin-db";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public feed of live announcements (already filtered by the display window
 * and priority). The site-wide components decide how each item is presented.
 */
export async function GET() {
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ announcements: [] });
  }
  try {
    const rows = await listActiveAnnouncements();
    const announcements = rows.map((row) => ({
      id: row.id,
      title: row.title,
      message: row.message,
      imageUrl: row.image_url,
      ctaLabel: row.cta_label,
      ctaUrl: row.cta_url,
      displayType: row.display_type,
      priority: row.priority,
    }));
    return NextResponse.json(
      { announcements },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } },
    );
  } catch {
    return NextResponse.json({ announcements: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
