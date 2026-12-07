import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  requireAdminApi: vi.fn(),
  listSettings: vi.fn(),
  getSetting: vi.fn(),
  setSettingsAtomically: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => ({ requireAdminApi: mocks.requireAdminApi }));
vi.mock("@/lib/admin-db", () => ({
  listSettings: mocks.listSettings,
  getSetting: mocks.getSetting,
  setSettingsAtomically: mocks.setSettingsAtomically,
}));
vi.mock("@/lib/admin-input", () => ({
  parseBookPromoSettings: (value: unknown) => ({ input: value }),
}));

import { GET, PUT } from "./route";

const promo = {
  enabled: false,
  heading: "THE ENDTIMES PROPHETIC GUIDE",
  description: "A ministry guide.",
  imageUrl: "/images/EPMBook.jpg",
  ctaLabel: "Get Your Copy",
  ctaUrl: "/bookstore",
  repeatDays: 7,
  startAt: null,
  endAt: null,
};

function putRequest(body: unknown) {
  return new NextRequest("http://localhost/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdminApi.mockResolvedValue(null);
  mocks.setSettingsAtomically.mockResolvedValue(undefined);
});

describe("PUT /api/admin/settings", () => {
  it("validates and writes all settings in one batch operation", async () => {
    const response = await PUT(putRequest({
      settings: [
        { key: "bookPromo", value: promo },
        { key: "siteTheme", value: { preset: "white" } },
        { key: "homepage", value: { showGalleryHighlights: true, showAnnouncements: false, showNextEvent: true } },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mocks.requireAdminApi).toHaveBeenCalledWith("super");
    expect(mocks.setSettingsAtomically).toHaveBeenCalledOnce();
    const [updates] = mocks.setSettingsAtomically.mock.calls[0] as [{ key: string; value: unknown }[]];
    expect(updates.map((entry) => entry.key)).toEqual(["bookPromo", "siteTheme", "homepage"]);
    expect(updates[2].value).toEqual({
      showGalleryHighlights: true,
      showAnnouncements: false,
      showNextEvent: true,
    });
  });

  it("rejects the full batch without writing if one entry is invalid", async () => {
    const response = await PUT(putRequest({
      settings: [
        { key: "bookPromo", value: promo },
        { key: "homepage", value: null },
      ],
    }));

    expect(response.status).toBe(400);
    expect(mocks.setSettingsAtomically).not.toHaveBeenCalled();
  });

  it("returns safe database guidance without exposing raw connection details", async () => {
    mocks.setSettingsAtomically.mockRejectedValue(
      Object.assign(new Error("password authentication failed for postgres://admin:private-secret@db.example/app"), { code: "28P01" }),
    );
    const response = await PUT(putRequest({ key: "homepage", value: { showAnnouncements: true } }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.diagnostic.failureClass).toBe("authentication-failed");
    expect(body.error).toContain("DATABASE_URL");
    expect(JSON.stringify(body)).not.toContain("private-secret");
    expect(JSON.stringify(body)).not.toContain("db.example");
  });
});

describe("GET /api/admin/settings", () => {
  it("returns the saved settings using the expected editor response shape", async () => {
    mocks.listSettings.mockResolvedValue([{
      key: "bookPromo",
      value: promo,
      updated_at: new Date("2026-12-07T00:00:00.000Z"),
    }]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settings).toEqual([expect.objectContaining({ key: "bookPromo", value: promo })]);
    expect(mocks.requireAdminApi).toHaveBeenCalledWith("super");
  });
});
