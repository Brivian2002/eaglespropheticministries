import "server-only";

import type { AdminPostInput, AdminEventInput, ContentStatus } from "@/lib/admin-db";

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
  return base || `post-${Date.now()}`;
}

const CONTENT_STATUS: ContentStatus[] = ["draft", "published", "scheduled"];

function parseStatus(value: unknown): ContentStatus {
  return CONTENT_STATUS.includes(value as ContentStatus) ? (value as ContentStatus) : "draft";
}

function parseStringArray(value: unknown, max: number, maxLen = 40): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, max);
}

function parseUrlField(value: unknown, maxLen = 500): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const trimmed = value.trim().slice(0, maxLen);
  if (!/^(https?:\/\/|\/)/i.test(trimmed)) return null;
  return trimmed;
}

export function parsePostInput(body: unknown): { input: AdminPostInput } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!title || title.length > 200) return { error: "A title of at most 200 characters is required." };
  const content = typeof record.content === "string" ? record.content.slice(0, 200_000) : "";
  const summary = typeof record.summary === "string" ? record.summary.trim().slice(0, 300) : "";
  const slugInput =
    typeof record.slug === "string" && record.slug.trim() ? record.slug.trim() : slugifyTitle(title);
  const slug = slugInput
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
  if (!slug) return { error: "A URL slug is required." };
  const labels = parseStringArray(record.labels, 8);
  const tags = parseStringArray(record.tags, 12);
  const category =
    typeof record.category === "string" && record.category.trim()
      ? record.category.trim().slice(0, 60)
      : "blog";
  const featuredImage = parseUrlField(record.featuredImage);
  const author =
    typeof record.author === "string" && record.author.trim()
      ? record.author.trim().slice(0, 100)
      : "Eagles Prophetic Ministries";
  const status = parseStatus(record.status);
  const seoTitle =
    typeof record.seoTitle === "string" && record.seoTitle.trim()
      ? record.seoTitle.trim().slice(0, 120)
      : null;
  const seoDescription =
    typeof record.seoDescription === "string" && record.seoDescription.trim()
      ? record.seoDescription.trim().slice(0, 300)
      : null;

  let publishedAt: Date | null = null;
  if (typeof record.publishedAt === "string" && record.publishedAt.trim()) {
    const parsed = new Date(record.publishedAt);
    if (Number.isNaN(parsed.getTime())) return { error: "The publication date is not valid." };
    publishedAt = parsed;
  } else if (status === "published") {
    publishedAt = new Date();
  }
  if (status === "scheduled" && !publishedAt) {
    return { error: "Scheduled posts need a publication date and time." };
  }

  return {
    input: {
      title, slug, content, summary, labels, category, tags,
      featuredImage, author, status, seoTitle, seoDescription, publishedAt,
    },
  };
}

export interface AdminEventInputFields {
  title: string;
  description: string;
  eventDate: string | null;
  endDate: string | null;
  location: string;
  imageUrl: string | null;
  registrationLink: string | null;
  featured: boolean;
  status: ContentStatus;
}

export function parseEventInput(body: unknown): { input: AdminEventInput } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!title || title.length > 200) return { error: "A title of at most 200 characters is required." };
  const description = typeof record.description === "string" ? record.description.slice(0, 20_000) : "";
  const location = typeof record.location === "string" ? record.location.trim().slice(0, 200) : "";
  const eventDate =
    typeof record.eventDate === "string" && record.eventDate.trim() ? record.eventDate.trim() : null;
  const endDate =
    typeof record.endDate === "string" && record.endDate.trim() ? record.endDate.trim() : null;
  if (eventDate && Number.isNaN(new Date(eventDate).getTime())) {
    return { error: "The event date is not valid." };
  }
  if (endDate && Number.isNaN(new Date(endDate).getTime())) {
    return { error: "The end date is not valid." };
  }
  const imageUrl = parseUrlField(record.imageUrl);
  const registrationLink = parseUrlField(record.registrationLink);
  const status = parseStatus(record.status);
  const featured = record.featured === true;
  return {
    input: {
      title, description, eventDate, endDate, location,
      imageUrl, registrationLink, featured, status,
    },
  };
}

export interface AdminVideoInputFields {
  youtubeId: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  visible: boolean;
}

export function parseVideoInput(body: unknown): { input: AdminVideoInputFields } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!title || title.length > 200) return { error: "A title of at most 200 characters is required." };
  const url = typeof record.youtubeUrl === "string" ? record.youtubeUrl.trim() : "";
  const youtubeId = extractYouTubeIdPublic(url);
  if (!youtubeId) {
    return { error: "Provide a valid YouTube video URL (watch, youtu.be, embed, or Shorts)." };
  }
  const description = typeof record.description === "string" ? record.description.slice(0, 5000) : "";
  const category =
    typeof record.category === "string" && record.category.trim()
      ? record.category.trim().slice(0, 60)
      : "message";
  return {
    input: {
      youtubeId, title, description, category,
      featured: record.featured === true,
      visible: record.visible !== false,
    },
  };
}

export function extractYouTubeIdPublic(url: string): string | null {
  const value = url.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const host = parsed.hostname.toLowerCase();
  const isYouTube = ["youtube.com", "youtube-nocookie.com", "youtu.be"]
    .some((domain) => host === domain || host.endsWith(`.${domain}`));
  if (!isYouTube) return null;

  let candidate: string | null = null;
  if (host === "youtu.be" || host.endsWith(".youtu.be")) {
    candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === "/watch") {
    candidate = parsed.searchParams.get("v");
  } else {
    candidate = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})\/?$/)?.[1] ?? null;
  }
  return candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
}

export interface AdminGalleryInputFields {
  album: string;
  imageUrl: string;
  caption: string;
  altText: string;
  featured: boolean;
  visible: boolean;
}

export function parseGalleryInput(body: unknown): { input: AdminGalleryInputFields } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const album =
    typeof record.album === "string" && record.album.trim()
      ? record.album.trim().slice(0, 100)
      : "Ministry Gallery";
  const imageUrl = parseUrlField(record.imageUrl);
  if (!imageUrl) return { error: "Choose an image from the media library or provide an image URL." };
  const caption = typeof record.caption === "string" ? record.caption.trim().slice(0, 300) : "";
  const altText = typeof record.altText === "string" ? record.altText.trim().slice(0, 200) : caption;
  return {
    input: {
      album, imageUrl, caption, altText,
      featured: record.featured === true,
      visible: record.visible !== false,
    },
  };
}

export interface AdminAnnouncementInputFields {
  title: string;
  message: string;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  displayType: "popup" | "banner" | "home_notice";
  priority: "normal" | "important";
  startAt: string | null;
  endAt: string | null;
  active: boolean;
}

export function parseAnnouncementInput(
  body: unknown,
): { input: AdminAnnouncementInputFields } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!title || title.length > 200) return { error: "A title of at most 200 characters is required." };
  const message = typeof record.message === "string" ? record.message.trim().slice(0, 2000) : "";
  if (!message) return { error: "An announcement message is required." };
  const displayType =
    record.displayType === "banner" || record.displayType === "home_notice"
      ? record.displayType
      : "popup";
  const priority = record.priority === "important" ? "important" : "normal";
  const imageUrl = parseUrlField(record.imageUrl);
  const ctaLabel =
    typeof record.ctaLabel === "string" && record.ctaLabel.trim()
      ? record.ctaLabel.trim().slice(0, 60)
      : null;
  const ctaUrl = parseUrlField(record.ctaUrl);
  if (ctaLabel && !ctaUrl) return { error: "A call-to-action label needs a destination link." };
  const startAt =
    typeof record.startAt === "string" && record.startAt.trim() ? record.startAt.trim() : null;
  const endAt =
    typeof record.endAt === "string" && record.endAt.trim() ? record.endAt.trim() : null;
  if (startAt && Number.isNaN(new Date(startAt).getTime())) return { error: "The start date is not valid." };
  if (endAt && Number.isNaN(new Date(endAt).getTime())) return { error: "The expiry date is not valid." };
  return {
    input: {
      title, message, imageUrl, ctaLabel, ctaUrl, displayType, priority, startAt, endAt,
      active: record.active === true,
    },
  };
}

export interface BookPromoSettings {
  enabled: boolean;
  heading: string;
  description: string;
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  repeatDays: number;
  startAt: string | null;
  endAt: string | null;
}

export function parseBookPromoSettings(body: unknown): { input: BookPromoSettings } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request body." };
  const record = body as Record<string, unknown>;
  const heading =
    typeof record.heading === "string" && record.heading.trim()
      ? record.heading.trim().slice(0, 120)
      : "THE ENDTIMES PROPHETIC GUIDE";
  const description =
    typeof record.description === "string" && record.description.trim()
      ? record.description.trim().slice(0, 400)
      : "Understand biblical end-times prophecy with Prophet Gabriel Christ Alorgo's essential guide.";
  const imageUrl = parseUrlField(record.imageUrl) ?? "/images/EPMBook.jpg";
  const ctaLabel =
    typeof record.ctaLabel === "string" && record.ctaLabel.trim()
      ? record.ctaLabel.trim().slice(0, 60)
      : "Get Your Copy";
  const ctaUrl = parseUrlField(record.ctaUrl) ?? "/bookstore";
  const repeatDays =
    Number.isInteger(record.repeatDays) && (record.repeatDays as number) >= 1 && (record.repeatDays as number) <= 365
      ? (record.repeatDays as number)
      : 7;
  const startAt =
    typeof record.startAt === "string" && record.startAt.trim() ? record.startAt.trim() : null;
  const endAt = typeof record.endAt === "string" && record.endAt.trim() ? record.endAt.trim() : null;
  if (startAt && Number.isNaN(new Date(startAt).getTime())) return { error: "The campaign start date is not valid." };
  if (endAt && Number.isNaN(new Date(endAt).getTime())) return { error: "The campaign expiry date is not valid." };
  return {
    input: {
      enabled: record.enabled === true,
      heading, description, imageUrl, ctaLabel, ctaUrl, repeatDays, startAt, endAt,
    },
  };
}
