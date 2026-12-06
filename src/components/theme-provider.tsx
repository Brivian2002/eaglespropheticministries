"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Dark / light theme provider.
 *
 * Uses next-themes so the selected mode is applied to <html class="dark">
 * before hydration, persisted in localStorage, and honored on every page.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      storageKey="epm-theme"
      themes={["light", "dark"]}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
