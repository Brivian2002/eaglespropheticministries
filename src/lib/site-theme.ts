export type SiteTheme = { preset: "white" | "light-green" | "yellow" | "wine" | "custom"; background: string; foreground: string; accent: string; accentForeground: string; primary: string; primaryForeground: string };

const WINE = "#701a35";
const ORANGE = "#ef5318";

export const DEFAULT_SITE_THEME: SiteTheme = {
  preset: "white",
  background: "#fffdfb",
  foreground: "#35131d",
  accent: ORANGE,
  accentForeground: "#ffffff",
  primary: WINE,
  primaryForeground: "#ffffff",
};

export const SITE_THEME_PRESETS: Record<Exclude<SiteTheme["preset"], "custom">, SiteTheme> = {
  white: DEFAULT_SITE_THEME,
  "light-green": {
    preset: "light-green",
    background: "#f0fdf4",
    foreground: "#123524",
    accent: "#16a34a",
    accentForeground: "#ffffff",
    primary: "#15803d",
    primaryForeground: "#ffffff",
  },
  yellow: {
    preset: "yellow",
    background: "#fffbeb",
    foreground: "#3b2f0b",
    accent: "#ca8a04",
    accentForeground: "#ffffff",
    primary: "#a16207",
    primaryForeground: "#ffffff",
  },
  wine: {
    preset: "wine",
    background: "#fff7f7",
    foreground: "#35131d",
    accent: ORANGE,
    accentForeground: "#ffffff",
    primary: WINE,
    primaryForeground: "#ffffff",
  },
};

const HEX = /^#[0-9a-f]{6}$/i;
export function normalizeSiteTheme(value: unknown): SiteTheme {
  const candidate = value && typeof value === "object" ? value as Partial<SiteTheme> : {};
  const preset = candidate.preset && ["white", "light-green", "yellow", "wine", "custom"].includes(candidate.preset) ? candidate.preset : "white";
  if (preset !== "custom") return SITE_THEME_PRESETS[preset as Exclude<SiteTheme["preset"], "custom">];
  const safe = (input: unknown, fallback: string) => typeof input === "string" && HEX.test(input) ? input : fallback;
  return {
    preset: "custom",
    background: safe(candidate.background, DEFAULT_SITE_THEME.background),
    foreground: safe(candidate.foreground, DEFAULT_SITE_THEME.foreground),
    accent: safe(candidate.accent, DEFAULT_SITE_THEME.accent),
    accentForeground: safe(candidate.accentForeground, DEFAULT_SITE_THEME.accentForeground),
    primary: safe(candidate.primary, DEFAULT_SITE_THEME.primary),
    primaryForeground: safe(candidate.primaryForeground, DEFAULT_SITE_THEME.primaryForeground),
  };
}
