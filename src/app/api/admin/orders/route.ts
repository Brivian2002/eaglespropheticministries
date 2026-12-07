import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { listVerifiedOrders, upsertVerifiedOrder } from "@/lib/admin-db";
import { fetchWithTimeout } from "@/lib/http";
import { getCatalogProducts } from "@/lib/product-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, private, max-age=0", "X-Robots-Tag": "noindex, nofollow" };
const PAYSTACK_PAGE_SIZE = 100;

interface PaystackTransaction {
  reference?: unknown;
  status?: unknown;
  currency?: unknown;
  amount?: unknown;
  paid_at?: unknown;
  created_at?: unknown;
  metadata?: unknown;
  customer?: { email?: unknown; first_name?: unknown; last_name?: unknown };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function GET(request: NextRequest) {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  try {
    const page = Number(request.nextUrl.searchParams.get("page") || 1);
    const pageSize = Number(request.nextUrl.searchParams.get("pageSize") || 20);
    const search = request.nextUrl.searchParams.get("search") || "";
    return NextResponse.json(await listVerifiedOrders({ page, pageSize, search }), { headers });
  } catch {
    return NextResponse.json({ error: "Orders are temporarily unavailable. Please retry." }, { status: 503, headers });
  }
}

/** Import one bounded Paystack page. Repeating this action loads older pages. */
export async function POST(request: NextRequest) {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return NextResponse.json({ error: "Paystack is not configured for this deployment." }, { status: 503, headers });

  const page = Number(request.nextUrl.searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10_000) {
    return NextResponse.json({ error: "Invalid Paystack page." }, { status: 400, headers });
  }

  try {
    const response = await fetchWithTimeout(
      `https://api.paystack.co/transaction?status=success&perPage=${PAYSTACK_PAGE_SIZE}&page=${page}`,
      { headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store" },
      8_000,
    );
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.status !== true || !Array.isArray(payload?.data)) {
      return NextResponse.json({ error: "Paystack could not provide successful transactions. Stored orders were not changed." }, { status: 502, headers });
    }

    const products = await getCatalogProducts();
    let imported = 0;
    for (const rawTransaction of payload.data as PaystackTransaction[]) {
      const transaction = rawTransaction;
      const metadata = asRecord(transaction.metadata);
      const productId = metadata?.product_id;
      if (
        transaction.status !== "success" ||
        transaction.currency !== "GHS" ||
        typeof transaction.reference !== "string" ||
        !Number.isInteger(transaction.amount) || (transaction.amount as number) <= 0 ||
        (metadata?.payment_type !== undefined && metadata.payment_type !== "book") ||
        typeof productId !== "string"
      ) continue;

      // Match against the code-defined catalogue, not current active/price overrides:
      // a previously paid transaction must remain importable after a product change.
      const product = products.find((item) => item.id === productId);
      if (!product) continue;
      const paidAtRaw = typeof transaction.paid_at === "string"
        ? transaction.paid_at
        : typeof transaction.created_at === "string" ? transaction.created_at : "";
      const paidAt = new Date(paidAtRaw);
      if (!paidAtRaw || Number.isNaN(paidAt.getTime())) continue;

      const customer = transaction.customer;
      const customerName = [customer?.first_name, customer?.last_name]
        .filter((part): part is string => typeof part === "string")
        .join(" ")
        .trim();
      const historicalTitle = metadata?.product_title;
      await upsertVerifiedOrder({
        reference: transaction.reference,
        email: typeof customer?.email === "string" ? customer.email : "",
        customerName,
        productId: product.id,
        productTitle: typeof historicalTitle === "string" && historicalTitle.trim()
          ? historicalTitle.trim().slice(0, 200)
          : product.title,
        amount: transaction.amount as number,
        paidAt,
        metadata,
      });
      imported += 1;
    }

    const hasMore = Boolean(payload.meta?.next);
    return NextResponse.json({
      imported,
      scanned: payload.data.length,
      hasMore,
      nextPage: hasMore ? page + 1 : null,
    }, { headers });
  } catch {
    return NextResponse.json({ error: "Paystack sync could not be completed. Existing order records were preserved; retry the page." }, { status: 504, headers });
  }
}
