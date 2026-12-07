import { NextResponse } from "next/server";
import { getAdminRole, requireAdminApi } from "@/lib/admin-api";
import { getAdminOverviewStats, listPurchaseRecords, listAdminEvents, listAdminAnnouncements } from "@/lib/admin-db";
import { getActiveCatalogProducts } from "@/lib/product-config";
import { fetchBloggerPosts } from "@/lib/blogger-feed";
import { getSafeDatabaseFailure } from "@/lib/safe-database-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

async function withTimeout<T>(operation: Promise<T>, timeoutMs = 7_500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Dashboard operation timed out")), timeoutMs);
  });
  try {
    return await Promise.race([operation, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const role = await getAdminRole();
  const isSuper = role === "super";

  const results = await Promise.allSettled([
    withTimeout(getActiveCatalogProducts()),
    withTimeout(getAdminOverviewStats(0)),
    withTimeout(listAdminEvents()),
    withTimeout(listAdminAnnouncements()),
    isSuper ? withTimeout(listPurchaseRecords(10)) : Promise.resolve([]),
    withTimeout(
      fetchBloggerPosts({ maxResults: 1, signal: AbortSignal.timeout(2_500), throwOnHttpError: true }),
      3_000,
    ),
  ]);

  const [productsResult, statsResult, eventsResult, announcementsResult, purchasesResult, bloggerResult] = results;
  if (statsResult.status !== "fulfilled") {
    const failure = getSafeDatabaseFailure(
      statsResult.reason,
      "Dashboard totals could not be loaded.",
    );
    return NextResponse.json(
      failure,
      { status: 503, headers: noStoreHeaders() },
    );
  }

  const moduleErrors: string[] = [];
  const products = productsResult.status === "fulfilled" ? productsResult.value : [];
  if (productsResult.status !== "fulfilled") moduleErrors.push("The bookstore catalog count is temporarily unavailable.");
  const events = eventsResult.status === "fulfilled" ? eventsResult.value : [];
  const announcements = announcementsResult.status === "fulfilled" ? announcementsResult.value : [];
  if (eventsResult.status !== "fulfilled" || announcementsResult.status !== "fulfilled") {
    moduleErrors.push("Recent events and announcements could not be fully loaded.");
  }
  const purchases = purchasesResult.status === "fulfilled" ? purchasesResult.value : [];
  if (isSuper && purchasesResult.status !== "fulfilled") moduleErrors.push("Recent purchases are temporarily unavailable.");
  const bloggerPublished = bloggerResult.status === "fulfilled" ? bloggerResult.value.total : 0;
  const bloggerError = bloggerResult.status === "fulfilled" ? "" : "Blogger feed could not be reached.";

  const stats = {
    ...statsResult.value,
    products: { total: productsResult.status === "fulfilled" ? products.length : null },
  };
  if (isSuper && !stats.purchases.available) {
    moduleErrors.push("Download-ticket counts are temporarily unavailable; no payment total is shown here.");
  }
  const recentActivity = [
    ...[...events].sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime()).slice(0, 3).map((event) => ({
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
      moduleErrors,
      activityUnavailable: eventsResult.status !== "fulfilled" || announcementsResult.status !== "fulfilled",
      recentTransactions: purchases,
      recentActivity,
      generatedAt: new Date().toISOString(),
    },
    { headers: noStoreHeaders() },
  );
}
