import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  requireAdminApi: vi.fn(),
  listVerifiedOrders: vi.fn(),
  upsertVerifiedOrder: vi.fn(),
  fetchWithTimeout: vi.fn(),
  getCatalogProducts: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => ({ requireAdminApi: mocks.requireAdminApi }));
vi.mock("@/lib/admin-db", () => ({
  listVerifiedOrders: mocks.listVerifiedOrders,
  upsertVerifiedOrder: mocks.upsertVerifiedOrder,
}));
vi.mock("@/lib/http", () => ({ fetchWithTimeout: mocks.fetchWithTimeout }));
vi.mock("@/lib/product-config", () => ({ getCatalogProducts: mocks.getCatalogProducts }));

import { POST } from "./route";

const originalSecret = process.env.PAYSTACK_SECRET_KEY;

const product = {
  id: "the-endtimes-prophetic-guide-pdf",
  title: "The Endtimes Prophetic Guide",
  isActive: false,
  price: 20000,
  currency: "GHS",
};

function request(page = 1) {
  return new NextRequest(`http://localhost/api/admin/orders?page=${page}`, { method: "POST" });
}

function paystackResponse(data: unknown[], next: unknown = null) {
  return {
    ok: true,
    json: async () => ({ status: true, data, meta: { next } }),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.PAYSTACK_SECRET_KEY = "sk_test_only";
  mocks.requireAdminApi.mockResolvedValue(null);
  mocks.upsertVerifiedOrder.mockResolvedValue(undefined);
  mocks.getCatalogProducts.mockResolvedValue([product]);
  mocks.fetchWithTimeout.mockResolvedValue(paystackResponse([]));
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.PAYSTACK_SECRET_KEY;
  else process.env.PAYSTACK_SECRET_KEY = originalSecret;
});

describe("POST /api/admin/orders Paystack import", () => {
  it("imports successful GHS bookstore orders that were not previously stored, including historical prices", async () => {
    mocks.fetchWithTimeout.mockResolvedValue(paystackResponse([{
      reference: "paid-book-123",
      status: "success",
      currency: "GHS",
      amount: 16000,
      paid_at: "2026-11-30T12:30:00.000Z",
      metadata: {
        payment_type: "book",
        product_id: product.id,
        product_title: "The Endtimes Prophetic Guide",
      },
      customer: { email: "reader@example.com", first_name: "Ada", last_name: "Doe" },
    }]));

    const response = await POST(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.requireAdminApi).toHaveBeenCalledWith("super");
    expect(mocks.fetchWithTimeout).toHaveBeenCalledWith(
      "https://api.paystack.co/transaction?status=success&perPage=100&page=1",
      expect.objectContaining({ headers: { Authorization: "Bearer sk_test_only" } }),
      8_000,
    );
    expect(mocks.upsertVerifiedOrder).toHaveBeenCalledWith(expect.objectContaining({
      reference: "paid-book-123",
      email: "reader@example.com",
      customerName: "Ada Doe",
      productId: product.id,
      productTitle: "The Endtimes Prophetic Guide",
      amount: 16000,
      paidAt: new Date("2026-11-30T12:30:00.000Z"),
    }));
    expect(body).toEqual({ imported: 1, scanned: 1, hasMore: false, nextPage: null });
  });

  it("skips donations, unsupported products, failed transactions, and non-GHS records", async () => {
    mocks.fetchWithTimeout.mockResolvedValue(paystackResponse([
      { reference: "donation", status: "success", currency: "GHS", amount: 5000, paid_at: "2026-12-01T00:00:00Z", metadata: { payment_type: "donation" } },
      { reference: "unknown", status: "success", currency: "GHS", amount: 5000, paid_at: "2026-12-01T00:00:00Z", metadata: { payment_type: "book", product_id: "unknown-product" } },
      { reference: "failed", status: "failed", currency: "GHS", amount: 5000, paid_at: "2026-12-01T00:00:00Z", metadata: { payment_type: "book", product_id: product.id } },
      { reference: "usd", status: "success", currency: "USD", amount: 5000, paid_at: "2026-12-01T00:00:00Z", metadata: { payment_type: "book", product_id: product.id } },
    ]));

    const response = await POST(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.imported).toBe(0);
    expect(mocks.upsertVerifiedOrder).not.toHaveBeenCalled();
  });

  it("reports a next page so older Paystack transactions can be imported in bounded batches", async () => {
    mocks.fetchWithTimeout.mockResolvedValue(paystackResponse([], "next-page-cursor"));

    const response = await POST(request(3));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ imported: 0, scanned: 0, hasMore: true, nextPage: 4 });
    expect(mocks.fetchWithTimeout.mock.calls[0][0]).toContain("page=3");
  });

  it("requires Admin authentication and a configured Paystack secret before calling the gateway", async () => {
    mocks.requireAdminApi.mockResolvedValue(new Response("denied", { status: 401 }));
    const denied = await POST(request());
    expect(denied.status).toBe(401);
    expect(mocks.fetchWithTimeout).not.toHaveBeenCalled();

    mocks.requireAdminApi.mockResolvedValue(null);
    delete process.env.PAYSTACK_SECRET_KEY;
    const unconfigured = await POST(request());
    expect(unconfigured.status).toBe(503);
    expect(mocks.fetchWithTimeout).not.toHaveBeenCalled();
  });
});
