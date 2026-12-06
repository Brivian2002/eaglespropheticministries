import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSql: vi.fn(),
  isStagingVerificationBuild: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ getSql: mocks.getSql }));
vi.mock("@/lib/staging", () => ({ isStagingVerificationBuild: mocks.isStagingVerificationBuild }));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isStagingVerificationBuild.mockReturnValue(false);
});

describe("GET /api/settings", () => {
  it("returns persisted popup, homepage, and theme settings", async () => {
    const storedRows = [
      {
        key: "bookPromo",
        value: {
          enabled: true,
          heading: "A saved campaign",
          description: "A saved public description",
          imageUrl: "/media/book.jpg",
          ctaLabel: "Read more",
          ctaUrl: "/bookstore",
          repeatDays: 3,
        },
      },
      { key: "homepage", value: { showGalleryHighlights: false, showAnnouncements: true, showNextEvent: false } },
      {
        key: "siteTheme",
        value: {
          preset: "custom",
          background: "#ffffff",
          foreground: "#35131d",
          accent: "#2f855a",
          accentForeground: "#ffffff",
          primary: "#701a35",
          primaryForeground: "#ffffff",
        },
      },
    ];
    const signal = vi.fn().mockResolvedValue(storedRows);
    const query = vi.fn(() => ({ signal }));
    mocks.getSql.mockReturnValue(query);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.bookPromo).toMatchObject({ enabled: true, heading: "A saved campaign", repeatDays: 3 });
    expect(body.homepage).toEqual({ showGalleryHighlights: false, showAnnouncements: true, showNextEvent: false });
    expect(body.siteTheme).toMatchObject({ preset: "custom", primary: "#701a35", accent: "#2f855a" });
    expect(signal).toHaveBeenCalledOnce();
    expect(signal.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  });

  it("returns safe defaults when the bounded database read fails", async () => {
    mocks.getSql.mockImplementation(() => { throw new Error("database unavailable"); });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.bookPromo.enabled).toBe(false);
    expect(body.homepage).toEqual({ showGalleryHighlights: true, showAnnouncements: true, showNextEvent: true });
    expect(body.siteTheme).toMatchObject({ preset: "white", primary: "#701a35", accent: "#ef5318" });
  });
});
