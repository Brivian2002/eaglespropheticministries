"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminFetch, ErrorNote, SavedNote, toDateInputValue } from "@/components/admin/ui-bits";
import { DEFAULT_SITE_THEME, SITE_THEME_PRESETS, normalizeSiteTheme, type SiteTheme } from "@/lib/site-theme";

interface BookPromo {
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

interface HomepageSettings {
  showGalleryHighlights: boolean;
  showAnnouncements: boolean;
  showNextEvent: boolean;
}

export function SettingsManager() {
  const [promo, setPromo] = useState<BookPromo | null>(null);
  const [homepage, setHomepage] = useState<HomepageSettings | null>(null);
  const [siteTheme, setSiteTheme] = useState<SiteTheme>(DEFAULT_SITE_THEME);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ settings: { key: string; value: unknown }[] }>("/api/admin/settings");
    if (result.ok) {
      const map = Object.fromEntries(result.data.settings.map((row) => [row.key, row.value]));
      setPromo((map.bookPromo as BookPromo | undefined) ?? {
        enabled: false,
        heading: "THE ENDTIMES PROPHETIC GUIDE",
        description: "Understand biblical end-times prophecy with Prophet Gabriel Christ Alorgo's essential guide.",
        imageUrl: "/images/EPMBook.jpg",
        ctaLabel: "Get Your Copy",
        ctaUrl: "/bookstore",
        repeatDays: 7,
        startAt: null,
        endAt: null,
      });
      setSiteTheme(normalizeSiteTheme(map.siteTheme ?? DEFAULT_SITE_THEME));
      setHomepage((map.homepage as HomepageSettings | undefined) ?? {
        showGalleryHighlights: true,
        showAnnouncements: true,
        showNextEvent: true,
      });
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const save = async () => {
    if (!promo || !homepage) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...promo,
        startAt: promo.startAt ? new Date(promo.startAt).toISOString() : null,
        endAt: promo.endAt ? new Date(promo.endAt).toISOString() : null,
      };
      const result = await adminFetch<{ success: boolean }>("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          settings: [
            { key: "bookPromo", value: payload },
            { key: "siteTheme", value: siteTheme },
            { key: "homepage", value: homepage },
          ],
        }),
      });
      if (result.ok) {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 2500);
      } else {
        setError(result.error);
      }
    } catch {
      setError("Settings could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading settings…</div>;
  }

  if (!promo || !homepage) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Website Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Saved settings are not available yet, so the editor is being held open without changing any stored values.</p>
        </div>
        <Card className="rounded-xl border-border">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold text-foreground">Could not load the current settings</h2>
            <ErrorNote message={error || "The database did not return the saved settings."} />
            <p className="text-sm text-muted-foreground">The existing website settings have not been changed. Retry after the database connection is available; the editor will only enable saving after it has loaded the current values.</p>
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking…</> : "Retry loading settings"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Website Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control the book promotional popup and which homepage sections appear. Changes go live without a deployment.
          </p>
        </div>
        <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => void save()} disabled={saving}>
          {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : <><Save className="mr-2 h-4 w-4" /> Save settings</>}
        </Button>
      </div>

      <ErrorNote message={error} />
      <SavedNote show={saved} />

      <Card className="rounded-xl border-border">
        <CardContent className="space-y-4 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Book promotion popup</h2>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={promo.enabled} onChange={(event) => setPromo({ ...promo, enabled: event.target.checked })} />
              {promo.enabled ? "Enabled" : "Disabled"}
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="promo-heading">Promotional heading</Label>
              <Input id="promo-heading" value={promo.heading} onChange={(event) => setPromo({ ...promo, heading: event.target.value })} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="promo-cta">Call-to-action text</Label>
              <Input id="promo-cta" value={promo.ctaLabel} onChange={(event) => setPromo({ ...promo, ctaLabel: event.target.value })} className="mt-1" />
            </div>
          </div>
          <div>
            <Label htmlFor="promo-desc">Description</Label>
            <Textarea id="promo-desc" value={promo.description} onChange={(event) => setPromo({ ...promo, description: event.target.value })} rows={2} className="mt-1" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="promo-url">Destination link</Label>
              <Input id="promo-url" value={promo.ctaUrl} onChange={(event) => setPromo({ ...promo, ctaUrl: event.target.value })} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="promo-repeat">Show again after (days)</Label>
              <Input id="promo-repeat" type="number" min="1" max="365" value={promo.repeatDays} onChange={(event) => setPromo({ ...promo, repeatDays: Number(event.target.value) })} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="promo-start">Campaign starts</Label>
              <Input id="promo-start" type="datetime-local" value={toDateInputValue(promo.startAt)} onChange={(event) => setPromo({ ...promo, startAt: event.target.value })} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="promo-end">Campaign ends</Label>
              <Input id="promo-end" type="datetime-local" value={toDateInputValue(promo.endAt)} onChange={(event) => setPromo({ ...promo, endAt: event.target.value })} className="mt-1" />
            </div>
          </div>
          <div>
            <Label>Book image</Label>
            <div className="mt-1 flex items-center gap-3">
              <span className="relative h-20 w-16 overflow-hidden rounded-lg border border-border">
                <Image src={promo.imageUrl} alt="Book cover" fill sizes="64px" className="object-cover" unoptimized={promo.imageUrl.startsWith("/api/")} />
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Choose from library</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Display behaviour: appears after 7 seconds, once per visitor, and stays hidden for {promo.repeatDays} day(s) after dismissal.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-xl border-border">
        <CardContent className="space-y-3 p-4">
          <h2 className="text-sm font-semibold text-foreground">Homepage sections</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={homepage.showGalleryHighlights} onChange={(event) => setHomepage({ ...homepage, showGalleryHighlights: event.target.checked })} />
            Photo gallery highlights strip
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={homepage.showAnnouncements} onChange={(event) => setHomepage({ ...homepage, showAnnouncements: event.target.checked })} />
            Homepage announcement notices
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={homepage.showNextEvent} onChange={(event) => setHomepage({ ...homepage, showNextEvent: event.target.checked })} />
            Next upcoming event on the events banner
          </label>
        </CardContent>
      </Card>

      <Card className="rounded-xl border-border">
        <CardContent className="space-y-4 p-4">
          <div><h2 className="text-sm font-semibold text-foreground">Site color palette</h2><p className="mt-1 text-xs text-muted-foreground">The default combines warm white, wine red, bright orange accents, and deep green in the footer. Choose a preset or set custom colors; changes apply across the public site.</p></div>
          <div className="flex flex-wrap gap-2">{(Object.keys(SITE_THEME_PRESETS) as Array<keyof typeof SITE_THEME_PRESETS>).map((key) => <Button key={key} type="button" variant={siteTheme.preset === key ? "default" : "outline"} size="sm" onClick={() => setSiteTheme(SITE_THEME_PRESETS[key])}>{key === "light-green" ? "Light green" : key[0].toUpperCase() + key.slice(1)}</Button>)}<Button type="button" variant="outline" size="sm" onClick={() => setSiteTheme(DEFAULT_SITE_THEME)}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button></div>
          <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-medium">Background<input type="color" value={siteTheme.background} onChange={(e) => setSiteTheme({ ...siteTheme, preset: "custom", background: e.target.value })} className="mt-1 block h-9 w-full cursor-pointer rounded border" /></label><label className="text-xs font-medium">Accent<input type="color" value={siteTheme.accent} onChange={(e) => setSiteTheme({ ...siteTheme, preset: "custom", accent: e.target.value })} className="mt-1 block h-9 w-full cursor-pointer rounded border" /></label><label className="text-xs font-medium">Primary<input type="color" value={siteTheme.primary} onChange={(e) => setSiteTheme({ ...siteTheme, preset: "custom", primary: e.target.value })} className="mt-1 block h-9 w-full cursor-pointer rounded border" /></label></div>
        </CardContent>
      </Card>

      <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(url) => setPromo({ ...promo, imageUrl: url })} />
    </div>
  );
}
