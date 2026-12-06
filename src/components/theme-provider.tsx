"use client";
import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { DEFAULT_SITE_THEME, normalizeSiteTheme, type SiteTheme } from "@/lib/site-theme";

function applySiteTheme(theme: SiteTheme) {
  const root = document.documentElement;
  // These names are deliberately scoped to the public site in globals.css;
  // changing them must not recolor the separately styled admin dashboard.
  root.style.setProperty("--epm-site-background", theme.background);
  root.style.setProperty("--epm-site-foreground", theme.foreground);
  root.style.setProperty("--epm-site-primary", theme.primary);
  root.style.setProperty("--epm-site-primary-foreground", theme.primaryForeground);
  root.style.setProperty("--epm-site-accent", theme.accent);
  root.style.setProperty("--epm-site-accent-foreground", theme.accentForeground);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applySiteTheme(DEFAULT_SITE_THEME);
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5_000);
    fetch("/api/settings", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled && data?.siteTheme) applySiteTheme(normalizeSiteTheme(data.siteTheme));
      })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timer));
    return () => { cancelled = true; controller.abort(); window.clearTimeout(timer); };
  }, []);
  return <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="epm-theme" themes={["light", "dark"]} disableTransitionOnChange>{children}</NextThemesProvider>;
}
