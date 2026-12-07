import { describe, expect, it } from "vitest";
import {
  encodeBloggerPostContent,
  extractBloggerPostMetadata,
  stripBloggerPostMetadata,
} from "./blogger-post-meta";

describe("Blogger post metadata envelope", () => {
  it("round-trips custom EPM fields, including Unicode", () => {
    const metadata = {
      version: 1 as const,
      slug: "faith-in-action",
      summary: "A teaching for Ghana — hope and prayer.",
      category: "teaching",
      labels: ["teaching", "faith"],
      tags: ["prayer"],
      featuredImage: "https://example.com/image.jpg",
      author: "Eagles Prophetic Ministries",
      seoTitle: "Faith in Action",
      seoDescription: "A short description.",
    };
    const encoded = encodeBloggerPostContent("<p>Body</p>", metadata);
    expect(extractBloggerPostMetadata(encoded)).toEqual(metadata);
  });

  it("removes the internal marker from content while preserving HTML", () => {
    const encoded = encodeBloggerPostContent("<p>Visible body</p>", {
      version: 1,
      slug: "example",
    });
    expect(stripBloggerPostMetadata(encoded)).toBe("<p>Visible body</p>");
  });

  it("leaves content unchanged when there is no valid metadata marker", () => {
    expect(extractBloggerPostMetadata("<p>plain</p>")).toBeNull();
    expect(stripBloggerPostMetadata("<p>plain</p>")).toBe("<p>plain</p>");
  });
});
