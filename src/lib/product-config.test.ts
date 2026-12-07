import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ listProductOverrides: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin-db", () => ({ listProductOverrides: mocks.listProductOverrides }));
vi.mock("@/lib/staging", () => ({ isStagingVerificationBuild: () => false }));

import { clearProductOverridesCache, getCatalogProducts } from "./product-config";

beforeEach(() => {
  vi.clearAllMocks();
  clearProductOverridesCache();
  mocks.listProductOverrides.mockResolvedValue([
    {
      product_id: "the-endtimes-prophetic-guide-pdf",
      description: null,
      price: null,
      is_active: null,
      cover_image: "/images/updated-book-cover.webp",
      updated_at: new Date("2026-12-01T12:00:00Z"),
    },
  ]);
});

describe("catalog cover image overrides", () => {
  it("uses the Admin-selected book cover in the public product catalog", async () => {
    const products = await getCatalogProducts();
    const book = products.find((product) => product.id === "the-endtimes-prophetic-guide-pdf");
    expect(book?.coverImage).toBe("/images/updated-book-cover.webp");
  });

  it("keeps the bundled cover when the selected image is cleared", async () => {
    mocks.listProductOverrides.mockResolvedValue([
      {
        product_id: "the-endtimes-prophetic-guide-pdf",
        description: null,
        price: null,
        is_active: null,
        cover_image: null,
        updated_at: new Date("2026-12-01T12:00:00Z"),
      },
    ]);
    const products = await getCatalogProducts();
    const book = products.find((product) => product.id === "the-endtimes-prophetic-guide-pdf");
    expect(book?.coverImage).toBe("/images/EPMBook.jpg");
  });
});
