import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { describeBloggerError, mapBloggerPostToAdmin } from "./blogger-cms";
import { encodeBloggerPostContent } from "./blogger-post-meta";

describe("Blogger CMS mapping", () => {
  it("maps Blogger fields and EPM metadata into the Admin editor shape", () => {
    const content = encodeBloggerPostContent("<p>Teaching body</p>", {
      version: 1,
      slug: "faith-and-prayer",
      summary: "A short summary.",
      category: "teaching",
      labels: ["faith", "prayer"],
      tags: ["prophetic"],
      featuredImage: "https://example.com/featured.jpg",
      author: "Ministry Author",
      seoTitle: "Faith and Prayer",
      seoDescription: "SEO description.",
    });
    const post = mapBloggerPostToAdmin({
      id: "blogger-post-123",
      title: "Faith and Prayer",
      content,
      status: "LIVE",
      published: "2026-12-01T12:00:00Z",
      updated: "2026-12-02T12:00:00Z",
      labels: ["teaching", "faith", "prayer", "prophetic"],
      url: "https://example.blogspot.com/2026/12/native-url.html",
      author: { displayName: "Blogger Account" },
    });

    expect(post).toMatchObject({
      id: "blogger-post-123",
      slug: "faith-and-prayer",
      title: "Faith and Prayer",
      content: "<p>Teaching body</p>",
      summary: "A short summary.",
      category: "teaching",
      labels: ["faith", "prayer"],
      tags: ["prophetic"],
      featured_image: "https://example.com/featured.jpg",
      author: "Ministry Author",
      status: "published",
      seo_title: "Faith and Prayer",
      seo_description: "SEO description.",
      published_at: "2026-12-01T12:00:00Z",
      updated_at: "2026-12-02T12:00:00Z",
    });
    expect(post.content).not.toContain("EPM_CMS_META_V1");
  });

  it("maps scheduled and draft Blogger statuses and supplies sensible legacy defaults", () => {
    expect(mapBloggerPostToAdmin({ id: "2", status: "SCHEDULED" }).status).toBe("scheduled");
    expect(mapBloggerPostToAdmin({ id: "3", status: "DRAFT" }).status).toBe("draft");
    expect(mapBloggerPostToAdmin({ id: "4", url: "https://example.com/hello.html", content: "<p>Hello world</p>" }))
      .toMatchObject({ slug: "hello", summary: "Hello world", category: "blog", status: "published" });
  });

  it("names missing server configuration without exposing any values", () => {
    vi.stubEnv("BLOG_ID", "");
    vi.stubEnv("BLOGGER_CLIENT_ID", "");
    vi.stubEnv("BLOGGER_CLIENT_SECRET", "");
    vi.stubEnv("BLOGGER_REFRESH_TOKEN", "");
    const message = describeBloggerError(new Error("internal details"));
    expect(message).toContain("BLOG_ID");
    expect(message).toContain("BLOGGER_REFRESH_TOKEN");
    expect(message).not.toContain("internal details");
  });

  it("distinguishes rejected OAuth grants and permission/API configuration errors", () => {
    vi.stubEnv("BLOG_ID", "test-blog-id");
    vi.stubEnv("BLOGGER_CLIENT_ID", "test-client-id");
    vi.stubEnv("BLOGGER_CLIENT_SECRET", "test-client-secret");
    vi.stubEnv("BLOGGER_REFRESH_TOKEN", "test-refresh-token");
    expect(describeBloggerError({ response: { data: { error: "invalid_grant" } } })).toContain("refresh token");
    expect(describeBloggerError({ response: { status: 403, data: { error: { errors: [{ reason: "accessNotConfigured" }] } } } }))
      .toContain("not enabled");
    expect(describeBloggerError({ response: { status: 403, data: { error: { errors: [{ reason: "insufficientPermissions" }] } } } }))
      .toContain("lacks permission");
  });
});

afterEach(() => vi.unstubAllEnvs());
