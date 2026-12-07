import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminRole: vi.fn(),
  requireAdminApi: vi.fn(),
  getAdminOverviewStats: vi.fn(),
  listPurchaseRecords: vi.fn(),
  listAdminEvents: vi.fn(),
  listAdminAnnouncements: vi.fn(),
  getActiveCatalogProducts: vi.fn(),
  fetchBloggerPosts: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => ({
  getAdminRole: mocks.getAdminRole,
  requireAdminApi: mocks.requireAdminApi,
}));
vi.mock("@/lib/admin-db", () => ({
  getAdminOverviewStats: mocks.getAdminOverviewStats,
  listPurchaseRecords: mocks.listPurchaseRecords,
  listAdminEvents: mocks.listAdminEvents,
  listAdminAnnouncements: mocks.listAdminAnnouncements,
}));
vi.mock("@/lib/product-config", () => ({ getActiveCatalogProducts: mocks.getActiveCatalogProducts }));
vi.mock("@/lib/blogger-feed", () => ({ fetchBloggerPosts: mocks.fetchBloggerPosts }));

import { GET } from "./route";

const baseStats = {
  posts: { total: 4, published: 2, drafts: 1, scheduled: 1 },
  events: { total: 3, published: 2, upcoming: 1 },
  videos: { total: 2, visible: 2 },
  gallery: { total: 5, visible: 4, albums: 2 },
  announcements: { total: 1, active: 1 },
  products: { total: 0 },
  purchases: { total: 2, completed: 1, active: 1, available: true },
  media: { total: 6 },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdminApi.mockResolvedValue(null);
  mocks.getAdminRole.mockResolvedValue("super");
  mocks.getAdminOverviewStats.mockResolvedValue(baseStats);
  mocks.listPurchaseRecords.mockResolvedValue([]);
  mocks.listAdminEvents.mockResolvedValue([]);
  mocks.listAdminAnnouncements.mockResolvedValue([]);
  mocks.getActiveCatalogProducts.mockResolvedValue([
    { id: "book", title: "Book", price: 10, currency: "GHS", category: "pdf", isActive: true },
  ]);
  mocks.fetchBloggerPosts.mockResolvedValue({ posts: [], total: 7 });
});

describe("GET /api/admin/overview", () => {
  it("keeps core totals available when the Blogger feed and activity panels fail", async () => {
    mocks.fetchBloggerPosts.mockRejectedValue(new Error("external feed unavailable"));
    mocks.listAdminEvents.mockRejectedValue(new Error("events unavailable"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.stats.posts.published).toBe(2);
    expect(body.stats.products.total).toBe(1);
    expect(body.bloggerError).toBe("Blogger feed could not be reached.");
    expect(body.activityUnavailable).toBe(true);
    expect(body.moduleErrors).toContain("Recent events and announcements could not be fully loaded.");
    expect(JSON.stringify(body)).not.toContain("external feed unavailable");
  });

  it("uses Blogger's count as canonical published-teaching source and sorts event activity by edit time", async () => {
    mocks.getAdminOverviewStats.mockResolvedValue({ ...baseStats, posts: { ...baseStats.posts, published: 9 } });
    mocks.listAdminEvents.mockResolvedValue([
      { title: "Older event", updated_at: new Date("2026-12-01T12:00:00Z"), status: "published" },
      { title: "Recently edited event", updated_at: new Date("2026-12-05T12:00:00Z"), status: "published" },
    ]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.bloggerPublished).toBe(7);
    expect(body.activityUnavailable).toBe(false);
    expect(body.recentActivity[0].label).toBe("Recently edited event");
  });

  it("returns Blogger and catalog data with explicit unavailable values when database totals fail", async () => {
    mocks.getAdminOverviewStats.mockRejectedValue(new Error("database unavailable"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.databaseAvailable).toBe(false);
    expect(body.bloggerPublished).toBe(7);
    expect(body.stats.posts.total).toBeNull();
    expect(body.stats.videos.visible).toBeNull();
    expect(body.stats.products.total).toBe(1);
    expect(body.moduleErrors.join(" ")).toContain("Database-backed dashboard totals are temporarily unavailable");
    expect(JSON.stringify(body)).not.toContain("database unavailable");
  });
});
