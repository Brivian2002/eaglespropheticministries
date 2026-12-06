import { NextResponse } from "next/server";
import { listPublishedAdminPosts } from "@/lib/admin-db";
import { stripHtml } from "@/lib/blogger-feed";
import { isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public feed of dashboard-managed posts, shaped like Blogger posts so the
 * teachings UI can merge both sources seamlessly. Scheduled posts appear
 * automatically once their publication time arrives.
 */
export async function GET(request: Request) {
  const maxResults = Math.min(
    Number(new URL(request.url).searchParams.get("maxResults") || "50") || 50,
    100,
  );
  if (isStagingVerificationBuild()) {
    return NextResponse.json({ posts: [], total: 0 });
  }
  try {
    const rows = await listPublishedAdminPosts(maxResults);
    const posts = rows.map((row) => {
      const combinedLabels = Array.from(
        new Set(
          [
            row.category && row.category !== "blog" ? row.category : "",
            ...row.labels,
            ...row.tags,
          ].filter(Boolean),
        ),
      );
      return {
        id: `admin-${row.id}`,
        title: row.title,
        content: row.content,
        summary: row.summary || stripHtml(row.content),
        published: (row.published_at ?? row.created_at).toISOString(),
        updated: row.updated_at.toISOString(),
        url: `/teachings/${row.slug}`,
        slug: row.slug,
        thumbnail: row.featured_image,
        labels: combinedLabels,
        author: row.author,
      };
    });
    return NextResponse.json(
      { posts, total: posts.length },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ posts: [], total: 0 }, { headers: { "Cache-Control": "no-store" } });
  }
}
