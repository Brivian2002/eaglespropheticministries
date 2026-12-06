import { NextResponse } from "next/server";
import { getSetting } from "@/lib/admin-db";
import { isStagingVerificationBuild } from "@/lib/staging";
import { DEFAULT_SITE_THEME, normalizeSiteTheme } from "@/lib/site-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PublicBookPromo {
  enabled: boolean;
  heading: string;
  description: string;
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  repeatDays: number;
  startAt: string | null;
  endAt: string | null;
}

const DEFAULT_BOOK_PROMO: PublicBookPromo = {
  enabled: false,
  heading: "THE ENDTIMES PROPHETIC GUIDE",
  description:
    "Understand biblical end-times prophecy with Prophet Gabriel Christ Alorgo's essential guide.",
  imageUrl: "/images/EPMBook.jpg",
  ctaLabel: "Get Your Copy",
  ctaUrl: "/bookstore",
  repeatDays: 7,
  startAt: null,
  endAt: null,
};

const DEFAULT_HOMEPAGE = {
  showGalleryHighlights: true,
  showAnnouncements: true,
  showNextEvent: true,
};

/** Public subset of dashboard settings consumed by the live website. */
export async function GET() {
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ bookPromo: DEFAULT_BOOK_PROMO, homepage: DEFAULT_HOMEPAGE });
  }
  try {
    const settingsPromise = Promise.all([
      getSetting<PublicBookPromo>("bookPromo"),
      getSetting<Partial<typeof DEFAULT_HOMEPAGE>>("homepage"),
      getSetting<unknown>("siteTheme"),
    ]);
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("settings-timeout")), 2_500));
    const [bookPromo, homepage, siteTheme] = await Promise.race([settingsPromise, timeout]);
    return NextResponse.json(
      {
        bookPromo: bookPromo ? { ...DEFAULT_BOOK_PROMO, ...bookPromo } : DEFAULT_BOOK_PROMO,
        homepage: { ...DEFAULT_HOMEPAGE, ...(homepage ?? {}) },
        siteTheme: normalizeSiteTheme(siteTheme ?? DEFAULT_SITE_THEME),
      },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } },
    );
  } catch {
    return NextResponse.json(
      { bookPromo: DEFAULT_BOOK_PROMO, homepage: DEFAULT_HOMEPAGE, siteTheme: DEFAULT_SITE_THEME },
      { status: 200, headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } },
    );
  }
}
