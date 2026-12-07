import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  requireAdminApi: vi.fn(),
  listProductOverrides: vi.fn(),
  listPurchaseRecords: vi.fn(),
  upsertProductOverride: vi.fn(),
  clearProductOverridesCache: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => ({ requireAdminApi: mocks.requireAdminApi }));
vi.mock("@/lib/admin-db", () => ({
  listProductOverrides: mocks.listProductOverrides,
  listPurchaseRecords: mocks.listPurchaseRecords,
  upsertProductOverride: mocks.upsertProductOverride,
}));
vi.mock("@/lib/product-config", () => ({ clearProductOverridesCache: mocks.clearProductOverridesCache }));

import { PUT } from "./route";

const coverImage = "/api/media/123e4567-e89b-12d3-a456-426614174000";

function request(body: unknown) {
  return new NextRequest("http://localhost/api/admin/products", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdminApi.mockResolvedValue(null);
  mocks.upsertProductOverride.mockResolvedValue({ product_id: "the-endtimes-prophetic-guide-pdf", cover_image: coverImage });
});

describe("PUT /api/admin/products cover image", () => {
  it("saves an uploaded media-library cover while preserving the current product update flow", async () => {
    const response = await PUT(request({
      productId: "the-endtimes-prophetic-guide-pdf",
      price: 16000,
      description: "A ministry book.",
      isActive: true,
      coverImage,
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.requireAdminApi).toHaveBeenCalledWith("super");
    expect(mocks.upsertProductOverride).toHaveBeenCalledWith(expect.objectContaining({
      productId: "the-endtimes-prophetic-guide-pdf",
      coverImage,
      price: 16000,
      isActive: true,
    }));
    expect(body.override.cover_image).toBe(coverImage);
    expect(mocks.clearProductOverridesCache).toHaveBeenCalledOnce();
  });

  it("rejects external image locations instead of persisting untrusted URLs", async () => {
    const response = await PUT(request({
      productId: "the-endtimes-prophetic-guide-pdf",
      coverImage: "https://attacker.example/cover.jpg",
    }));

    expect(response.status).toBe(400);
    expect(mocks.upsertProductOverride).not.toHaveBeenCalled();
  });

  it("preserves backward compatibility when older Admin clients omit the image field", async () => {
    await PUT(request({ productId: "the-endtimes-prophetic-guide-pdf" }));
    expect(mocks.upsertProductOverride).toHaveBeenCalledWith(expect.objectContaining({ coverImage: undefined }));
  });
});
