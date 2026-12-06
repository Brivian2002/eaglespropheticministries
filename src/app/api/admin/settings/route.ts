import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getSetting, listSettings, setSetting } from "@/lib/admin-db";
import { parseBookPromoSettings } from "@/lib/admin-input";
import { normalizeSiteTheme } from "@/lib/site-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export async function GET() {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  try {
    const settings = await listSettings();
    return NextResponse.json({ settings }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "Settings are temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }

  try {
    if (body.key === "bookPromo") {
      const parsed = parseBookPromoSettings(body.value);
      if ("error" in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400, headers: noStoreHeaders() });
      }
      await setSetting("bookPromo", parsed.input);
      return NextResponse.json({ success: true, key: "bookPromo", value: parsed.input }, { headers: noStoreHeaders() });
    }
    if (body.key === "siteTheme") {
      const value = normalizeSiteTheme(body.value);
      await setSetting("siteTheme", value);
      return NextResponse.json({ success: true, key: "siteTheme", value }, { headers: noStoreHeaders() });
    }
    if (body.key === "homepage") {
      if (!body.value || typeof body.value !== "object") {
        return NextResponse.json({ error: "Invalid homepage settings." }, { status: 400, headers: noStoreHeaders() });
      }
      const value = body.value as Record<string, unknown>;
      const cleaned = {
        showGalleryHighlights: value.showGalleryHighlights === true,
        showAnnouncements: value.showAnnouncements === true,
        showNextEvent: value.showNextEvent === true,
      };
      await setSetting("homepage", cleaned);
      return NextResponse.json({ success: true, key: "homepage", value: cleaned }, { headers: noStoreHeaders() });
    }
    return NextResponse.json({ error: "Unknown settings key." }, { status: 400, headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "Settings could not be saved. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function HEAD() {
  const promo = await getSetting("bookPromo");
  return new NextResponse(null, {
    status: promo ? 200 : 404,
    headers: noStoreHeaders(),
  });
}
