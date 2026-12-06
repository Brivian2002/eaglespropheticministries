"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Megaphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PublicAnnouncement {
  id: string;
  title: string;
  message: string;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  displayType: "popup" | "banner" | "home_notice";
  priority: "normal" | "important";
}

const POPUP_DELAY_MS = 5000;
const POPUP_REPEAT_MS = 7 * 24 * 60 * 60 * 1000; // re-show a dismissed popup after a week

function readDismissal(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function writeDismissal(key: string): void {
  try {
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    /* private mode — the popup simply re-shows next visit */
  }
}

/**
 * Live announcement surfaces driven by the dashboard:
 *  - "banner": dismissible site-wide bar under the header.
 *  - "popup": delayed modal, remembered per visitor for a week.
 *  - "home_notice": rendered by the homepage section component.
 */
export function AnnouncementSurfaces() {
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);
  const [banner, setBanner] = useState<PublicAnnouncement | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(true);
  const [popup, setPopup] = useState<PublicAnnouncement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/announcements", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled || !Array.isArray(data.announcements)) return;
        const items = data.announcements as PublicAnnouncement[];
        setAnnouncements(items);
      } catch {
        /* announcements are optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Pick the highest-priority banner the visitor has not dismissed (deferred
  // to a microtask so the effect does not cascade synchronously).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const banners = announcements.filter((item) => item.displayType === "banner");
      const active = banners.find((item) => {
        const dismissedAt = readDismissal(`epm-ann-banner-${item.id}`);
        return dismissedAt === null;
      });
      setBanner(active ?? null);
      setBannerDismissed(active === null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [announcements]);

  // Delayed popup for the highest-priority popup announcement.
  useEffect(() => {
    const popups = announcements.filter((item) => item.displayType === "popup");
    if (popups.length === 0) return;
    const candidate = popups[0];
    const timer = window.setTimeout(() => {
      const dismissedAt = readDismissal(`epm-ann-popup-${candidate.id}`);
      if (dismissedAt !== null && Date.now() - dismissedAt < POPUP_REPEAT_MS) return;
      setPopup(candidate);
    }, POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [announcements]);

  const dismissBanner = useCallback(() => {
    if (banner) writeDismissal(`epm-ann-banner-${banner.id}`);
    setBannerDismissed(true);
  }, [banner]);

  const dismissPopup = useCallback(() => {
    if (popup) writeDismissal(`epm-ann-popup-${popup.id}`);
    setPopup(null);
  }, [popup]);

  return (
    <>
      {/* Site-wide announcement bar */}
      <AnimatePresence>
        {banner && !bannerDismissed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="sticky top-16 z-40 overflow-hidden border-b border-gold/25 bg-royal text-white"
            role="region"
            aria-label="Ministry announcement"
          >
            <div className="container mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:px-8">
              <Megaphone className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-sm">
                <span className="font-semibold text-gold">{banner.title}</span>
                <span className="ml-2 hidden text-white/80 sm:inline">{banner.message}</span>
                {banner.ctaLabel && banner.ctaUrl && (
                  <Link
                    href={banner.ctaUrl}
                    className="ml-3 inline-flex items-center rounded-full bg-gold px-3 py-0.5 text-xs font-semibold text-royal-dark hover:bg-gold-dark"
                  >
                    {banner.ctaLabel}
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Dismiss announcement"
                className="rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popup announcement */}
      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-4 sm:items-center"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) dismissPopup();
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="announcement-title"
              initial={{ y: 24, scale: 0.97, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 12, scale: 0.98, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-gold/25 bg-background shadow-2xl"
            >
              {popup.imageUrl && (
                <div className="relative h-40 bg-muted">
                  <Image
                    src={popup.imageUrl}
                    alt={popup.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 448px"
                  />
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-royal/10">
                      <Bell className="h-4 w-4 text-royal" />
                    </span>
                    <h2 id="announcement-title" className="font-[var(--font-playfair)] text-base font-bold text-foreground">
                      {popup.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={dismissPopup}
                    aria-label="Close announcement"
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{popup.message}</p>
                {popup.ctaLabel && popup.ctaUrl && (
                  <Button asChild className="mt-4 w-full bg-royal font-semibold text-white hover:bg-royal-light">
                    <Link href={popup.ctaUrl}>{popup.ctaLabel}</Link>
                  </Button>
                )}
                <button
                  type="button"
                  onClick={dismissPopup}
                  className="mt-2 w-full text-center text-xs text-muted-foreground underline-offset-2 hover:underline"
                >
                  Don&apos;t show this again for now
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Homepage notice card fed by the same announcements feed. */
export function HomeNoticeSection({ announcements }: { announcements: PublicAnnouncement[] }) {
  const notices = announcements.filter((item) => item.displayType === "home_notice");
  if (notices.length === 0) return null;
  return (
    <div className="container mx-auto max-w-6xl px-4 md:px-8">
      <div className="grid gap-3 md:grid-cols-2">
        {notices.slice(0, 2).map((notice) => (
          <div
            key={notice.id}
            className={`flex flex-col gap-2 rounded-2xl border p-5 ${
              notice.priority === "important"
                ? "border-royal/30 bg-royal/5"
                : "border-border bg-card"
            }`}
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Megaphone className={`h-4 w-4 ${notice.priority === "important" ? "text-royal" : "text-gold-dark"}`} />
              {notice.title}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{notice.message}</p>
            {notice.ctaLabel && notice.ctaUrl && (
              <Link
                href={notice.ctaUrl}
                className="mt-1 inline-flex w-fit items-center text-sm font-semibold text-royal underline-offset-4 hover:underline dark:text-gold"
              >
                {notice.ctaLabel}
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
