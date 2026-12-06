import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCatalogProducts } from "@/lib/product-config";
import { upsertVerifiedOrder } from "@/lib/admin-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return NextResponse.json({ error: "Payment webhook is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") || "";
  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  const supplied = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (supplied.length !== expectedBuffer.length || !timingSafeEqual(expectedBuffer, supplied)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }
  let event: any;
  try { event = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 }); }
  if (event.event !== "charge.success") return NextResponse.json({ received: true });
  const tx = event.data;
  const reference = typeof tx?.reference === "string" ? tx.reference : "";
  const amount = tx?.amount;
  const currency = tx?.currency;
  if (!reference || tx?.status !== "success" || currency !== "GHS" || !Number.isInteger(amount)) {
    return NextResponse.json({ error: "Webhook transaction did not pass validation." }, { status: 400 });
  }
  const products = await getCatalogProducts();
  const metadata = tx.metadata && typeof tx.metadata === "object" ? tx.metadata : {};
  const productId = typeof metadata.product_id === "string" ? metadata.product_id : "";
  const product = products.find((item) => item.id === productId && item.isActive && item.price === amount && item.currency === "GHS");
  if (!product) return NextResponse.json({ error: "Transaction product or amount could not be verified." }, { status: 400 });
  const paidAt = new Date(tx.paid_at || tx.transaction_date || Date.now());
  await upsertVerifiedOrder({
    reference, email: typeof tx.customer?.email === "string" ? tx.customer.email : "",
    customerName: typeof tx.customer?.first_name === "string" ? `${tx.customer.first_name} ${tx.customer.last_name || ""}`.trim() : "",
    productId: product.id, productTitle: product.title, amount, paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt, metadata: tx.metadata,
  });
  return NextResponse.json({ received: true, stored: true });
}
