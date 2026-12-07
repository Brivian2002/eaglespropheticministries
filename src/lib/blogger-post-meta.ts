export interface BloggerPostMetadata {
  version: 1;
  slug?: string;
  summary?: string;
  category?: string;
  labels?: string[];
  tags?: string[];
  featuredImage?: string | null;
  author?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

const META_MARKER = /<!--\s*EPM_CMS_META_V1:([A-Za-z0-9_-]+)\s*-->/g;

export function encodeBloggerPostContent(content: string, metadata: BloggerPostMetadata): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ ...metadata, version: 1 }));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `<!--EPM_CMS_META_V1:${encoded}-->\n${content}`;
}

export function extractBloggerPostMetadata(content: string): BloggerPostMetadata | null {
  META_MARKER.lastIndex = 0;
  const match = META_MARKER.exec(content);
  META_MARKER.lastIndex = 0;
  if (!match) return null;
  try {
    const base64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || (parsed as { version?: unknown }).version !== 1) return null;
    return parsed as BloggerPostMetadata;
  } catch {
    return null;
  }
}

export function stripBloggerPostMetadata(content: string): string {
  META_MARKER.lastIndex = 0;
  const cleaned = content.replace(META_MARKER, "").replace(/^\s+/, "");
  META_MARKER.lastIndex = 0;
  return cleaned;
}
