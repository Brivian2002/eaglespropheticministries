import { NextResponse } from "next/server";
import { listPublishedAdminEvents } from "@/lib/admin-db";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public feed of dashboard-managed ministry events (structured data). */
export async function GET() {
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ events: [] });
  }
  try {
    const rows = await listPublishedAdminEvents(50);
    const events = rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      eventDate: row.event_date ? row.event_date.toISOString() : null,
      endDate: row.end_date ? row.end_date.toISOString() : null,
      location: row.location,
      imageUrl: row.image_url,
    }));
    return NextResponse.json(
      { events },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ events: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
