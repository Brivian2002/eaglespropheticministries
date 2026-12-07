import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { DEFAULT_SITE_THEME, normalizeSiteTheme } from "@/lib/site-theme";
import { deserializeSettingValue } from "@/lib/settings-values";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const DEFAULT_BOOK_PROMO = {
  enabled: false,
  heading: "THE ENDTIMES PROPHETIC GUIDE",
  description: "Understand biblical end-times prophecy with Prophet Gabriel Christ Alorgo's essential guide.",
  imageUrl: "/images/EPMBook.jpg",
  ctaLabel: "Get Your Copy",
  ctaUrl: "/bookstore",
  repeatDays: 7,
  startAt: null as string | null,
  endAt: null as string | null,
};

const DEFAULT_HOMEPAGE = { showGalleryHighlights: true, showAnnouncements: true, showNextEvent: true };
const PUBLIC_CACHE_HEADERS = { "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=15" };

type SettingRow = { key: string; value: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeText(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

function safeUrl(value: unknown, fallback: string): string {
  return typeof value === "string" && /^(https?:\/\/|\/)/i.test(value.trim())
    ? value.trim().slice(0, 500)
    : fallback;
}

function safeDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || Number.isNaN(new Date(value).getTime())) return null;
  return value.trim();
}

function normalizeBookPromo(value: unknown) {
  const record = isRecord(value) ? value : {};
  const repeatDays = Number.isInteger(record.repeatDays) && Number(record.repeatDays) >= 1 && Number(record.repeatDays) <= 365
    ? Number(record.repeatDays)
    : DEFAULT_BOOK_PROMO.repeatDays;
  return {
    enabled: record.enabled === true,
    heading: safeText(record.heading, DEFAULT_BOOK_PROMO.heading, 120),
    description: safeText(record.description, DEFAULT_BOOK_PROMO.description, 400),
    imageUrl: safeUrl(record.imageUrl, DEFAULT_BOOK_PROMO.imageUrl),
    ctaLabel: safeText(record.ctaLabel, DEFAULT_BOOK_PROMO.ctaLabel, 60),
    ctaUrl: safeUrl(record.ctaUrl, DEFAULT_BOOK_PROMO.ctaUrl),
    repeatDays,
    startAt: safeDate(record.startAt),
    endAt: safeDate(record.endAt),
  };
}

async function readPublicSettings(): Promise<Map<string, unknown>> {
  const sql = getSql();
  // Do not call ensureAdminSchema here: the public path must never perform the
  // dashboard's full set of table migrations before reading its three rows.
  const rows = await sql<SettingRow[]>`
    SELECT key, value
    FROM epm_admin_settings
    WHERE key IN ('bookPromo', 'homepage', 'siteTheme')
  `.signal(AbortSignal.timeout(2_500));
  return new Map(rows.map((row) => [row.key, deserializeSettingValue(row.value)]));
}

function buildPublicSettings(stored: Map<string, unknown>) {
  const storedHomepage = stored.get("homepage");
  const homepageRecord = isRecord(storedHomepage) ? storedHomepage : {};
  const homepage = {
    showGalleryHighlights: typeof homepageRecord.showGalleryHighlights === "boolean" ? homepageRecord.showGalleryHighlights : DEFAULT_HOMEPAGE.showGalleryHighlights,
    showAnnouncements: typeof homepageRecord.showAnnouncements === "boolean" ? homepageRecord.showAnnouncements : DEFAULT_HOMEPAGE.showAnnouncements,
    showNextEvent: typeof homepageRecord.showNextEvent === "boolean" ? homepageRecord.showNextEvent : DEFAULT_HOMEPAGE.showNextEvent,
  };

  return {
    bookPromo: normalizeBookPromo(stored.get("bookPromo")),
    homepage,
    siteTheme: normalizeSiteTheme(stored.get("siteTheme") ?? DEFAULT_SITE_THEME),
    staging: isStagingVerificationBuild(),
  };
}

/** Public settings use a small, bounded read and never initialize the admin schema. */
export async function GET() {
  try {
    const stored = await readPublicSettings();
    return NextResponse.json(buildPublicSettings(stored), { headers: PUBLIC_CACHE_HEADERS });
  } catch {
    return NextResponse.json(
      buildPublicSettings(new Map()),
      { headers: PUBLIC_CACHE_HEADERS },
    );
  }
}
