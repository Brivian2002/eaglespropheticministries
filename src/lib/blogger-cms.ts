import "server-only";

import { google, blogger_v3 } from "googleapis";
import type { AdminPostInput } from "@/lib/admin-db";
import {
  encodeBloggerPostContent,
  extractBloggerPostMetadata,
  stripBloggerPostMetadata,
} from "@/lib/blogger-post-meta";

export interface BloggerAdminPost {
  id: string;
  slug: string;
  title: string;
  content: string;
  summary: string;
  labels: string[];
  category: string;
  tags: string[];
  featured_image: string | null;
  author: string;
  status: "draft" | "published" | "scheduled";
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  updated_at: string;
}

function getBlogId(): string {
  const id = process.env.BLOG_ID?.trim();
  if (!id) throw new Error("Blogger is not configured.");
  return id;
}

function getBlogger() {
  const clientId = process.env.BLOGGER_CLIENT_ID?.trim();
  const clientSecret = process.env.BLOGGER_CLIENT_SECRET?.trim();
  const refreshToken = process.env.BLOGGER_REFRESH_TOKEN?.trim();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Blogger publishing is not configured.");
  }
  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.blogger({ version: "v3", auth });
}

export function mapBloggerPostToAdmin(post: blogger_v3.Schema$Post): BloggerAdminPost {
  const content = post.content ?? "";
  const metadata = extractBloggerPostMetadata(content);
  const labels = metadata?.labels ?? post.labels ?? [];
  const id = post.id ?? "";
  const publishedAt = post.published ?? post.updated ?? null;
  const status = post.status === "DRAFT" ? "draft" : post.status === "SCHEDULED" ? "scheduled" : "published";
  return {
    id,
    slug: metadata?.slug || slugFromUrl(post.url, id),
    title: post.title ?? "Untitled",
    content: stripBloggerPostMetadata(content),
    summary: metadata?.summary ?? (stripBloggerPostMetadata(content).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)),
    labels,
    category: metadata?.category ?? labels[0] ?? "blog",
    tags: metadata?.tags ?? [],
    featured_image: metadata?.featuredImage ?? post.images?.[0]?.url ?? null,
    author: metadata?.author ?? post.author?.displayName ?? "Eagles Prophetic Ministries",
    status,
    seo_title: metadata?.seoTitle ?? null,
    seo_description: metadata?.seoDescription ?? null,
    published_at: publishedAt,
    updated_at: post.updated ?? publishedAt ?? new Date(0).toISOString(),
  };
}

function slugFromUrl(url: string | null | undefined, id: string): string {
  const segment = url?.split("/").pop()?.replace(/\.html(?:\?.*)?$/, "");
  return segment || `blogger-${id}`;
}

function requestBody(input: AdminPostInput): blogger_v3.Schema$Post {
  const postLabels = [...new Set([input.category, ...input.labels, ...input.tags].map((v) => v.trim()).filter(Boolean))];
  const metaContent = encodeBloggerPostContent(input.content, {
    version: 1,
    slug: input.slug,
    summary: input.summary,
    category: input.category,
    labels: input.labels,
    tags: input.tags,
    featuredImage: input.featuredImage,
    author: input.author,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  });
  return {
    title: input.title,
    content: metaContent,
    labels: postLabels,
    ...(input.featuredImage ? { images: [{ url: input.featuredImage }] } : {}),
  };
}

async function listByStatus(status: "DRAFT" | "LIVE" | "SCHEDULED"): Promise<blogger_v3.Schema$Post[]> {
  const api = getBlogger();
  const blogId = getBlogId();
  const posts: blogger_v3.Schema$Post[] = [];
  let pageToken: string | undefined;
  do {
    const response = await api.posts.list({
      blogId,
      status: [status],
      view: "ADMIN",
      fetchBodies: true,
      fetchImages: true,
      maxResults: 500,
      ...(pageToken ? { pageToken } : {}),
    });
    posts.push(...(response.data.items ?? []));
    pageToken = response.data.nextPageToken ?? undefined;
  } while (pageToken);
  return posts;
}

export async function listBloggerAdminPosts(): Promise<BloggerAdminPost[]> {
  const grouped = await Promise.all([listByStatus("DRAFT"), listByStatus("LIVE"), listByStatus("SCHEDULED")]);
  const unique = new Map<string, blogger_v3.Schema$Post>();
  for (const post of grouped.flat()) if (post.id) unique.set(post.id, post);
  return [...unique.values()]
    .map(mapBloggerPostToAdmin)
    .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
}

async function applyStatus(postId: string, status: AdminPostInput["status"], publishedAt: Date | null): Promise<void> {
  const api = getBlogger();
  const blogId = getBlogId();
  if (status === "draft") {
    await api.posts.revert({ blogId, postId });
  } else {
    await api.posts.publish({
      blogId,
      postId,
      ...(status === "scheduled" && publishedAt ? { publishDate: publishedAt.toISOString() } : {}),
    });
  }
}

export async function createBloggerAdminPost(input: AdminPostInput): Promise<BloggerAdminPost> {
  const api = getBlogger();
  const blogId = getBlogId();
  const created = await api.posts.insert({
    blogId,
    isDraft: true,
    fetchBody: true,
    fetchImages: true,
    requestBody: requestBody(input),
  });
  const id = created.data.id;
  if (!id) throw new Error("Blogger did not return a post identifier.");
  if (input.status !== "draft") await applyStatus(id, input.status, input.publishedAt);
  const saved = await api.posts.get({ blogId, postId: id, view: "ADMIN", fetchBody: true, fetchImages: true });
  return mapBloggerPostToAdmin(saved.data);
}

export async function updateBloggerAdminPost(id: string, input: AdminPostInput): Promise<BloggerAdminPost> {
  const api = getBlogger();
  const blogId = getBlogId();
  const current = await api.posts.get({ blogId, postId: id, view: "ADMIN", fetchBody: false });
  const updated = await api.posts.update({
    blogId,
    postId: id,
    fetchBody: true,
    fetchImages: true,
    requestBody: requestBody(input),
  });
  if (input.status !== "draft" || current.data.status !== "DRAFT") {
    await applyStatus(id, input.status, input.publishedAt);
  }
  const saved = await api.posts.get({ blogId, postId: updated.data.id || id, view: "ADMIN", fetchBody: true, fetchImages: true });
  return mapBloggerPostToAdmin(saved.data);
}

export async function deleteBloggerAdminPost(id: string): Promise<void> {
  await getBlogger().posts.delete({ blogId: getBlogId(), postId: id });
}
