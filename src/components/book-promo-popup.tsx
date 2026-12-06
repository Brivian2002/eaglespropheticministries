"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BookPromoSettings {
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

const SHOW_DELAY_MS = 7000;
const DISMISS_KEY = "epm-book-promo-dismissed-at";

/**
 * Dashboard-controlled promotional popup for THE ENDTIMES PROPHETIC GUIDE.
 * Frequency: shown after a short delay, then hidden for `repeatDays` once the
 * visitor dismisses it. Fully disableable from the admin dashboard.
 */
export function BookPromoPopup() {
  const [promo, setPromo] = useState<BookPromoSettings | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/settings", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled || !data?.bookPromo?.enabled) return;
        const settings = data.bookPromo as BookPromoSettings;
        const now = Date.now();
        if (settings.startAt && new Date(settings.startAt).getTime() > now) return;
        if (settings.endAt && new Date(settings.endAt).getTime() < now) return;
        setPromo(settings);
      } catch {
        /* promo is optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!promo?.enabled) return;
    const timer = window.setTimeout(() => {
      let dismissedAt: number | null = null;
      try {
        const raw = window.localStorage.getItem(DISMISS_KEY);
        dismissedAt = raw ? Number(raw) : null;
      } catch {
        dismissedAt = null;
      }
      const repeatMs = Math.max(1, promo.repeatDays) * 24 * 60 * 60 * 1000;
      if (dismissedAt !== null && Number.isFinite(dismissedAt) && Date.now() - dismissedAt < repeatMs) {
        return;
      }
      setVisible(true);
    }, SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [promo]);

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* private mode */
    }
    setVisible(false);
  }, []);

  const isInternal = promo?.ctaUrl?.startsWith("/");

  return (
    <AnimatePresence>
      {visible && promo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) dismiss();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-promo-title"
            initial={{ y: 28, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 14, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 24 }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-gold/30 bg-background shadow-2xl"
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close book promotion"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/40 p-1.5 text-white backdrop-blur transition-colors hover:bg-black/60"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col sm:flex-row">
              <div className="relative flex items-center justify-center bg-gradient-to-br from-royal-dark via-royal to-royal-dark p-6 sm:w-44 sm:shrink-0">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.22),transparent_60%)]" aria-hidden="true" />
                <div className="relative w-24 sm:w-28">
                  <Image
                    src={promo.imageUrl}
                    alt="Cover of THE ENDTIMES PROPHETIC GUIDE"
                    width={200}
                    height={266}
                    className="rounded-md object-contain shadow-xl ring-1 ring-gold/50"
                  />
                </div>
              </div>

              <div className="flex-1 p-5">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-dark dark:text-gold">
                  <Sparkles className="h-3 w-3" /> New from the ministry
                </p>
                <h2 id="book-promo-title" className="mt-2 font-[var(--font-playfair)] text-lg font-bold leading-snug text-foreground">
                  {promo.heading}
                </h2>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  by Prophet Gabriel Christ Alorgo
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{promo.description}</p>
                <Button asChild className="mt-4 w-full bg-gold font-semibold text-royal-dark hover:bg-gold-dark sm:w-auto">
                  {isInternal ? (
                    <Link href={promo.ctaUrl} onClick={dismiss}>
                      <BookOpen className="mr-2 h-4 w-4" /> {promo.ctaLabel}
                    </Link>
                  ) : (
                    <a href={promo.ctaUrl} target="_blank" rel="noopener noreferrer" onClick={dismiss}>
                      <BookOpen className="mr-2 h-4 w-4" /> {promo.ctaLabel}
                    </a>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
