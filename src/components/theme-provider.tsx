"use client";
import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { DEFAULT_SITE_THEME, type SiteTheme } from "@/lib/site-theme";

function applySiteTheme(theme: SiteTheme) {
  const root = document.documentElement;
  root.style.setProperty("--background", theme.background);
  root.style.setProperty("--foreground", theme.foreground);
  root.style.setProperty("--primary", theme.primary);
  root.style.setProperty("--primary-foreground", theme.primaryForeground);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-foreground", theme.accentForeground);
  root.style.setProperty("--ring", theme.accent);
  root.style.setProperty("--sidebar-primary", theme.primary);
  root.style.setProperty("--sidebar-accent", `${theme.accent}18`);
  root.style.setProperty("--sidebar-accent-foreground", theme.primary);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applySiteTheme(DEFAULT_SITE_THEME);
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5_000);
    fetch("/api/settings", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => { if (!cancelled && data?.siteTheme) applySiteTheme(data.siteTheme); })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timer));
    return () => { cancelled = true; controller.abort(); window.clearTimeout(timer); };
  }, []);
  return <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="epm-theme" themes={["light", "dark"]} disableTransitionOnChange>{children}</NextThemesProvider>;
}
