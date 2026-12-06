import { NextResponse } from "next/server";
import { getAdminRole, requireAdminApi } from "@/lib/admin-api";
import { getAdminOverviewStats, listPurchaseRecords, listAdminEvents, listAdminAnnouncements } from "@/lib/admin-db";
import { getActiveCatalogProducts } from "@/lib/product-config";
import { fetchBloggerPosts } from "@/lib/blogger-feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const role = await getAdminRole();

  try {
    const products = await getActiveCatalogProducts();
    let bloggerPublished = 0;
    let bloggerError = "";
    try {
      const { total } = await fetchBloggerPosts({ maxResults: 1 });
      bloggerPublished = total;
    } catch {
      bloggerError = "Blogger feed could not be reached.";
    }

    const isSuper = role === "super";
    const [stats, events, announcements, purchases] = await Promise.all([
      getAdminOverviewStats(products.length),
      listAdminEvents(),
      listAdminAnnouncements(),
      isSuper ? listPurchaseRecords(10) : Promise.resolve([]),
    ]);

    const recentActivity = [
      ...events.slice(0, 3).map((event) => ({
        kind: "Event" as const,
        label: event.title,
        at: event.updated_at.toISOString(),
        status: event.status,
      })),
      ...announcements.slice(0, 3).map((item) => ({
        kind: "Announcement" as const,
        label: item.title,
        at: item.updated_at.toISOString(),
        status: item.active ? "active" : "off",
      })),
    ]
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 6);

    return NextResponse.json(
      {
        role,
        stats,
        products: isSuper
          ? products.map((product) => ({
              id: product.id,
              title: product.title,
              price: product.price,
              currency: product.currency,
              category: product.category,
              isActive: product.isActive,
            }))
          : [],
        bloggerPublished,
        bloggerError,
        recentTransactions: purchases,
        recentActivity,
        generatedAt: new Date().toISOString(),
      },
      { headers: noStoreHeaders() },
    );
  } catch {
    return NextResponse.json(
      { error: "The dashboard data is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
