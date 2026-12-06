import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { listVerifiedOrders, upsertVerifiedOrder } from "@/lib/admin-db";
import { fetchWithTimeout } from "@/lib/http";
import { getCatalogProducts } from "@/lib/product-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, private, max-age=0", "X-Robots-Tag": "noindex, nofollow" };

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

export async function POST() {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return NextResponse.json({ error: "Paystack is not configured for this deployment." }, { status: 503, headers });
  try {
    const existing = await listVerifiedOrders({ page: 1, pageSize: 100 });
    const products = await getCatalogProducts();
    let refreshed = 0;
    for (const order of existing.rows) {
      const response = await fetchWithTimeout(`https://api.paystack.co/transaction/verify/${encodeURIComponent(order.reference)}`, {
        headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store",
      }, 8_000);
      const payload = await response.json().catch(() => null);
      const tx = payload?.data;
      const product = products.find((item) => item.id === order.product_id && item.isActive);
      if (response.ok && payload?.status === true && tx?.status === "success" && tx?.currency === "GHS" && tx?.reference === order.reference && Number.isInteger(tx?.amount) && product && tx.amount === product.price) {
        const paidAt = new Date(tx.paid_at || tx.transaction_date || order.paid_at);
        await upsertVerifiedOrder({ reference: order.reference, email: tx.customer?.email || order.email, customerName: `${tx.customer?.first_name || ""} ${tx.customer?.last_name || ""}`.trim(), productId: product.id, productTitle: product.title, amount: tx.amount, paidAt: Number.isNaN(paidAt.getTime()) ? order.paid_at : paidAt, metadata: tx.metadata });
        refreshed += 1;
      }
    }
    return NextResponse.json({ refreshed }, { headers });
  } catch {
    return NextResponse.json({ error: "Paystack refresh timed out or failed. Stored webhook orders were not changed." }, { status: 504, headers });
  }
}
