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

const BLOGGER_ENV_KEYS = [
  "BLOG_ID",
  "BLOGGER_CLIENT_ID",
  "BLOGGER_CLIENT_SECRET",
  "BLOGGER_REFRESH_TOKEN",
] as const;

function missingBloggerEnvironment(): string[] {
  return BLOGGER_ENV_KEYS.filter((key) => !process.env[key]?.trim());
}

/** Returns a safe, actionable message; never includes an environment value or OAuth response body. */
export function describeBloggerError(error: unknown): string {
  const missing = missingBloggerEnvironment();
  if (missing.length) {
    return `Blogger configuration is incomplete. Add these Vercel Production variables: ${missing.join(", ")}, then redeploy.`;
  }

  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const response = value.response && typeof value.response === "object"
    ? value.response as Record<string, unknown>
    : {};
  const status = typeof response.status === "number" ? response.status : undefined;
  const data = response.data && typeof response.data === "object"
    ? response.data as Record<string, unknown>
    : {};
  const apiDetails = data.error && typeof data.error === "object" ? data.error as Record<string, unknown> : {};
  const apiError = typeof data.error === "string"
    ? data.error
    : typeof apiDetails.status === "string" ? apiDetails.status : "";
  const errors = Array.isArray(apiDetails.errors) ? apiDetails.errors : [];
  const reasons = errors.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const value = (entry as Record<string, unknown>).reason;
    return typeof value === "string" ? [value] : [];
  });
  const reason = [
    typeof data.error_description === "string" ? data.error_description : "",
    typeof apiDetails.message === "string" ? apiDetails.message : "",
    ...reasons,
  ].join(" ");
  const code = typeof value.code === "string" ? value.code : "";
  const message = typeof value.message === "string" ? value.message : "";

  if (apiError === "invalid_grant" || code === "invalid_grant" || /invalid_grant/i.test(message)) {
    return "Google rejected the Blogger refresh token. It may be expired, revoked, or issued for a different OAuth client/account. Reauthorize the Blogger account with the Blogger scope, update the refresh token in Vercel, and redeploy.";
  }
  if (status === 401 || apiError === "unauthorized") {
    return "Google rejected the Blogger OAuth credentials. Recheck the OAuth client and refresh-token pairing in Vercel, then redeploy.";
  }
  if (status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(reason)) {
    return "The Blogger API is not enabled for the Google Cloud project used by these OAuth credentials.";
  }
  if (status === 403) {
    return "The authorized Google account lacks permission for this Blogger blog, or its consent did not grant the Blogger scope. Reauthorize the correct blog owner account.";
  }
  if (status === 404) {
    return "Blogger could not find this blog for the authorized account. Verify BLOG_ID and that the OAuth account has access to that blog.";
  }
  if (code === "ENOTFOUND" || code === "ETIMEDOUT" || code === "ECONNRESET") {
    return "The server could not reach Google Blogger. Check the deployment's outbound network availability and retry.";
  }
  return status
    ? `Blogger API request failed with HTTP ${status}. Check the authorized Blogger account and API availability, then retry.`
    : "Blogger API request failed before a response was received. Check the OAuth connection and deployment logs, then retry.";
}

function getBlogger() {
  const clientId = process.env.BLOGGER_CLIENT_ID?.trim();
  const clientSecret = process.env.BLOGGER_CLIENT_SECRET?.trim();
  const refreshToken = process.env.BLOGGER_REFRESH_TOKEN?.trim();
  if (!clientId || !clientSecret || !refreshToken) throw new Error("Blogger OAuth is not configured.");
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
