import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getSetting, listSettings, setSettingsAtomically } from "@/lib/admin-db";
import { parseBookPromoSettings } from "@/lib/admin-input";
import { getSafeDatabaseFailure } from "@/lib/safe-database-error";
import { normalizeSiteTheme } from "@/lib/site-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

type SettingsKey = "bookPromo" | "siteTheme" | "homepage";
type SettingsUpdate = { key: SettingsKey; value: unknown };
type NormalizedUpdate = { ok: true; update: SettingsUpdate } | { ok: false; error: string };

function normalizeUpdate(key: unknown, value: unknown): NormalizedUpdate {
  if (key === "bookPromo") {
    const parsed = parseBookPromoSettings(value);
    return "error" in parsed
      ? { ok: false, error: parsed.error }
      : { ok: true, update: { key, value: parsed.input } };
  }
  if (key === "siteTheme") {
    return { ok: true, update: { key, value: normalizeSiteTheme(value) } };
  }
  if (key === "homepage") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, error: "Invalid homepage settings." };
    }
    const input = value as Record<string, unknown>;
    return {
      ok: true,
      update: {
        key,
        value: {
          showGalleryHighlights: input.showGalleryHighlights === true,
          showAnnouncements: input.showAnnouncements === true,
          showNextEvent: input.showNextEvent === true,
        },
      },
    };
  }
  return { ok: false, error: "Unknown settings key." };
}

export async function GET() {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  try {
    const settings = await listSettings();
    return NextResponse.json({ settings }, { headers: noStoreHeaders() });
  } catch (error) {
    const failure = getSafeDatabaseFailure(error, "Settings are temporarily unavailable.");
    return NextResponse.json(failure, { status: 503, headers: noStoreHeaders() });
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdminApi("super");
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }

  const input = body as Record<string, unknown>;
  const batch = Array.isArray(input.settings) ? input.settings : [{ key: input.key, value: input.value }];
  if (batch.length === 0 || batch.length > 3) {
    return NextResponse.json({ error: "Provide between one and three settings." }, { status: 400, headers: noStoreHeaders() });
  }

  const updates: SettingsUpdate[] = [];
  const seen = new Set<string>();
  for (const item of batch) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return NextResponse.json({ error: "Invalid settings entry." }, { status: 400, headers: noStoreHeaders() });
    }
    const entry = item as Record<string, unknown>;
    if (typeof entry.key !== "string" || seen.has(entry.key)) {
      return NextResponse.json({ error: "Setting keys must be valid and unique." }, { status: 400, headers: noStoreHeaders() });
    }
    seen.add(entry.key);
    const normalized = normalizeUpdate(entry.key, entry.value);
    if (!normalized.ok) {
      return NextResponse.json({ error: normalized.error }, { status: 400, headers: noStoreHeaders() });
    }
    updates.push(normalized.update);
  }

  try {
    await setSettingsAtomically(updates);
    if (!Array.isArray(input.settings)) {
      return NextResponse.json(
        { success: true, key: updates[0].key, value: updates[0].value },
        { headers: noStoreHeaders() },
      );
    }
    return NextResponse.json({ success: true, settings: updates }, { headers: noStoreHeaders() });
  } catch (error) {
    const failure = getSafeDatabaseFailure(error, "Settings could not be saved.");
    return NextResponse.json(failure, { status: 503, headers: noStoreHeaders() });
  }
}

export async function HEAD() {
  const promo = await getSetting("bookPromo");
  return new NextResponse(null, {
    status: promo ? 200 : 404,
    headers: noStoreHeaders(),
  });
}
