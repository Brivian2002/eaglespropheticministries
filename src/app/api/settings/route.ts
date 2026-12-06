import { NextResponse } from "next/server";
import { DEFAULT_SITE_THEME } from "@/lib/site-theme";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 60;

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

/** Public settings must never initialize or wait on the admin database. */
export async function GET() {
  return NextResponse.json(
    { bookPromo: DEFAULT_BOOK_PROMO, homepage: DEFAULT_HOMEPAGE, siteTheme: DEFAULT_SITE_THEME, staging: isStagingVerificationBuild() },
    { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } },
  );
}
