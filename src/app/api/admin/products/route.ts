import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { clearProductOverridesCache } from "@/lib/product-config";
import { listProductOverrides, listPurchaseRecords, upsertProductOverride } from "@/lib/admin-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export async function GET() {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  try {
    const [overrides, purchases] = await Promise.all([listProductOverrides(), listPurchaseRecords(30)]);
    return NextResponse.json(
      { overrides, purchases },
      { headers: noStoreHeaders() },
    );
  } catch {
    return NextResponse.json(
      { error: "The bookstore data is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdminApi("super");
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: noStoreHeaders() });
  }

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  const knownIds = ["the-endtimes-prophetic-guide-pdf", "the-endtimes-prophetic-guide-android-app"];
  if (!knownIds.includes(productId)) {
    return NextResponse.json({ error: "Unknown product." }, { status: 400, headers: noStoreHeaders() });
  }

  let coverImage: string | null | undefined;
  if (Object.prototype.hasOwnProperty.call(body, "coverImage")) {
    if (body.coverImage === null) {
      coverImage = null;
    } else if (typeof body.coverImage === "string") {
      const candidate = body.coverImage.trim();
      const staticMedia = /^\/images\/(?!.*\.\.)[^?#\\\u0000-\u001f]{1,450}$/i.test(candidate);
      const uploadedMedia = /^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidate);
      if (!staticMedia && !uploadedMedia) {
        return NextResponse.json({ error: "Choose a cover image from the ministry media library." }, { status: 400, headers: noStoreHeaders() });
      }
      coverImage = candidate;
    } else {
      return NextResponse.json({ error: "Choose a cover image from the ministry media library." }, { status: 400, headers: noStoreHeaders() });
    }
  }

  let price: number | null = null;
  if (body.price !== undefined && body.price !== null) {
    if (!Number.isInteger(body.price) || (body.price as number) < 100 || (body.price as number) > 100_000_000) {
      return NextResponse.json(
        { error: "Price must be a whole number of pesewas of at least GHS 1.00." },
        { status: 400, headers: noStoreHeaders() },
      );
    }
    price = body.price as number;
  }

  let description: string | null = null;
  if (typeof body.description === "string" && body.description.trim()) {
    description = body.description.trim().slice(0, 500);
  }

  let isActive: boolean | null = null;
  if (typeof body.isActive === "boolean") isActive = body.isActive;

  try {
    const override = await upsertProductOverride({ productId, description, price, isActive, coverImage });
    clearProductOverridesCache();
    return NextResponse.json({ override }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The product could not be updated. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
