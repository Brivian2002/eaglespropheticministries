import "server-only";

import { getSql, ensureSchemaOnce } from "@/lib/db";
import { ensureDownloadTicketSchema } from "@/lib/download-ticket-store";
import { deserializeSettingValue } from "@/lib/settings-values";

/**
 * Internal content store for the ministry dashboard. Blogger remains the
 * public archive for legacy teachings; everything created here is served live
 * by the public APIs (/api/posts, /api/events, /api/videos, /api/gallery,
 * /api/announcements, /api/settings) without any code deployment.
 */

export type ContentStatus = "draft" | "published" | "scheduled";

export interface AdminPostRow {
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
  status: ContentStatus;
  seo_title: string | null;
  seo_description: string | null;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface AdminEventRow {
  id: string;
  title: string;
  description: string;
  event_date: Date | null;
  end_date: Date | null;
  location: string;
  image_url: string | null;
  registration_link: string | null;
  featured: boolean;
  status: ContentStatus;
  created_at: Date;
  updated_at: Date;
}

export interface AdminVideoRow {
  id: string;
  youtube_id: string;
  title: string;
  description: string;
  category: string;
  thumbnail: string | null;
  featured: boolean;
  visible: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface AdminGalleryRow {
  id: string;
  album: string;
  image_url: string;
  caption: string;
  alt_text: string;
  featured: boolean;
  visible: boolean;
  sort_order: number;
  created_at: Date;
}

export interface AdminAnnouncementRow {
  id: string;
  title: string;
  message: string;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  display_type: "popup" | "banner" | "home_notice";
  priority: "normal" | "important";
  start_at: Date | null;
  end_at: Date | null;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface AdminPostInput {
  title: string;
  slug: string;
  content: string;
  summary: string;
  labels: string[];
  category: string;
  tags: string[];
  featuredImage: string | null;
  author: string;
  status: ContentStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: Date | null;
}

export interface AdminEventInput {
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

async function ensureAdminSchema(): Promise<void> {
  await ensureSchemaOnce("admin", async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_posts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        summary TEXT NOT NULL DEFAULT '',
        labels TEXT[] NOT NULL DEFAULT '{}',
        category TEXT NOT NULL DEFAULT 'blog',
        tags TEXT[] NOT NULL DEFAULT '{}',
        featured_image TEXT,
        author TEXT NOT NULL DEFAULT 'Eagles Prophetic Ministries',
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled')),
        seo_title TEXT,
        seo_description TEXT,
        published_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    // Migrate the earlier single-tenant schema gracefully.
    await sql`ALTER TABLE epm_admin_posts ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'blog'`;
    await sql`ALTER TABLE epm_admin_posts ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}'`;
    await sql`ALTER TABLE epm_admin_posts ADD COLUMN IF NOT EXISTS seo_title TEXT`;
    await sql`ALTER TABLE epm_admin_posts ADD COLUMN IF NOT EXISTS seo_description TEXT`;
    await sql`DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'epm_admin_posts_status_check') THEN
        ALTER TABLE epm_admin_posts DROP CONSTRAINT IF EXISTS epm_admin_posts_status_check;
        ALTER TABLE epm_admin_posts ADD CONSTRAINT epm_admin_posts_status_check CHECK (status IN ('draft', 'published', 'scheduled'));
      END IF;
    END $$`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        event_date TIMESTAMPTZ,
        end_date TIMESTAMPTZ,
        location TEXT NOT NULL DEFAULT '',
        image_url TEXT,
        registration_link TEXT,
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_events ADD COLUMN IF NOT EXISTS registration_link TEXT`;
    await sql`ALTER TABLE epm_admin_events ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_videos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        youtube_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'message',
        thumbnail TEXT,
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        visible BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_gallery (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        album TEXT NOT NULL DEFAULT 'Ministry Gallery',
        image_url TEXT NOT NULL,
        caption TEXT NOT NULL DEFAULT '',
        alt_text TEXT NOT NULL DEFAULT '',
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        visible BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_announcements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        message TEXT NOT NULL DEFAULT '',
        image_url TEXT,
        cta_label TEXT,
        cta_url TEXT,
        display_type TEXT NOT NULL DEFAULT 'popup' CHECK (display_type IN ('popup', 'banner', 'home_notice')),
        priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important')),
        start_at TIMESTAMPTZ,
        end_at TIMESTAMPTZ,
        active BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_product_overrides (
        product_id TEXT PRIMARY KEY,
        description TEXT,
        price INTEGER,
        is_active BOOLEAN,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_product_overrides ADD COLUMN IF NOT EXISTS cover_image TEXT`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_media (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_paystack_orders (
        reference TEXT PRIMARY KEY, email TEXT NOT NULL DEFAULT '', customer_name TEXT NOT NULL DEFAULT '',
        product_id TEXT NOT NULL DEFAULT '', product_title TEXT NOT NULL DEFAULT 'Donation',
        amount INTEGER NOT NULL, currency TEXT NOT NULL CHECK (currency = 'GHS'),
        status TEXT NOT NULL DEFAULT 'success' CHECK (status = 'success'), paid_at TIMESTAMPTZ NOT NULL,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS epm_paystack_orders_paid_at_idx ON epm_paystack_orders (paid_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS epm_admin_posts_status_idx ON epm_admin_posts (status, updated_at)`;
    await sql`CREATE INDEX IF NOT EXISTS epm_admin_events_status_idx ON epm_admin_events (status, event_date)`;
    await sql`CREATE INDEX IF NOT EXISTS epm_admin_gallery_album_idx ON epm_admin_gallery (album, visible)`;
    await sql`CREATE INDEX IF NOT EXISTS epm_admin_videos_visible_idx ON epm_admin_videos (visible, sort_order)`;
  });
}

/** Ensure only the tables required for overview counts; avoid unrelated legacy migrations. */
async function ensureOverviewSchema(): Promise<void> {
  await ensureSchemaOnce("admin-overview", async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_posts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '', labels TEXT[] NOT NULL DEFAULT '{}',
        category TEXT NOT NULL DEFAULT 'blog', tags TEXT[] NOT NULL DEFAULT '{}', featured_image TEXT,
        author TEXT NOT NULL DEFAULT 'Eagles Prophetic Ministries',
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled')),
        seo_title TEXT, seo_description TEXT, published_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_posts ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft'`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
        event_date TIMESTAMPTZ, end_date TIMESTAMPTZ, location TEXT NOT NULL DEFAULT '', image_url TEXT,
        registration_link TEXT, featured BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_events ADD COLUMN IF NOT EXISTS event_date TIMESTAMPTZ`;
    await sql`ALTER TABLE epm_admin_events ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft'`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_videos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), youtube_id TEXT NOT NULL, title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT 'message', thumbnail TEXT,
        featured BOOLEAN NOT NULL DEFAULT FALSE, visible BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_videos ADD COLUMN IF NOT EXISTS visible BOOLEAN NOT NULL DEFAULT TRUE`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_gallery (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), album TEXT NOT NULL DEFAULT 'Ministry Gallery',
        image_url TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', alt_text TEXT NOT NULL DEFAULT '',
        featured BOOLEAN NOT NULL DEFAULT FALSE, visible BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_gallery ADD COLUMN IF NOT EXISTS album TEXT NOT NULL DEFAULT 'Ministry Gallery'`;
    await sql`ALTER TABLE epm_admin_gallery ADD COLUMN IF NOT EXISTS visible BOOLEAN NOT NULL DEFAULT TRUE`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_announcements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title TEXT NOT NULL, message TEXT NOT NULL DEFAULT '',
        image_url TEXT, cta_label TEXT, cta_url TEXT,
        display_type TEXT NOT NULL DEFAULT 'popup' CHECK (display_type IN ('popup', 'banner', 'home_notice')),
        priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important')),
        start_at TIMESTAMPTZ, end_at TIMESTAMPTZ, active BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_announcements ADD COLUMN IF NOT EXISTS start_at TIMESTAMPTZ`;
    await sql`ALTER TABLE epm_admin_announcements ADD COLUMN IF NOT EXISTS end_at TIMESTAMPTZ`;
    await sql`ALTER TABLE epm_admin_announcements ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_media (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(), filename TEXT NOT NULL, mime_type TEXT NOT NULL,
        byte_size INTEGER NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  });
}

/* ── Posts ──────────────────────────────────────────────────────────── */

export async function listAdminPosts(): Promise<AdminPostRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminPostRow[]>`
    SELECT * FROM epm_admin_posts ORDER BY updated_at DESC LIMIT 500
  `;
}

/** Live posts: published now, or scheduled posts whose time has arrived. */
export async function listPublishedAdminPosts(limit = 50): Promise<AdminPostRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminPostRow[]>`
    SELECT * FROM epm_admin_posts
    WHERE status <> 'draft'
      AND (published_at IS NULL OR published_at <= NOW())
    ORDER BY COALESCE(published_at, created_at) DESC
    LIMIT ${limit}
  `;
}

export async function getAdminPostBySlug(slug: string): Promise<AdminPostRow | null> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminPostRow[]>`
    SELECT * FROM epm_admin_posts WHERE slug = ${slug} LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function adminSlugExists(slug: string, excludeId?: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = excludeId
    ? await getSql()`SELECT 1 FROM epm_admin_posts WHERE slug = ${slug} AND id <> ${excludeId} LIMIT 1`
    : await getSql()`SELECT 1 FROM epm_admin_posts WHERE slug = ${slug} LIMIT 1`;
  return rows.length > 0;
}

export async function createAdminPost(input: AdminPostInput): Promise<AdminPostRow> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminPostRow[]>`
    INSERT INTO epm_admin_posts
      (slug, title, content, summary, labels, category, tags, featured_image, author,
       status, seo_title, seo_description, published_at)
    VALUES
      (${input.slug}, ${input.title}, ${input.content}, ${input.summary}, ${input.labels},
       ${input.category}, ${input.tags}, ${input.featuredImage}, ${input.author},
       ${input.status}, ${input.seoTitle}, ${input.seoDescription}, ${input.publishedAt})
    RETURNING *
  `;
  return rows[0];
}

export async function updateAdminPost(id: string, input: AdminPostInput): Promise<AdminPostRow | null> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminPostRow[]>`
    UPDATE epm_admin_posts SET
      slug = ${input.slug},
      title = ${input.title},
      content = ${input.content},
      summary = ${input.summary},
      labels = ${input.labels},
      category = ${input.category},
      tags = ${input.tags},
      featured_image = ${input.featuredImage},
      author = ${input.author},
      status = ${input.status},
      seo_title = ${input.seoTitle},
      seo_description = ${input.seoDescription},
      published_at = ${input.publishedAt},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] ?? null;
}

export async function deleteAdminPost(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_posts WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Events ─────────────────────────────────────────────────────────── */

export async function listAdminEvents(): Promise<AdminEventRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminEventRow[]>`
    SELECT * FROM epm_admin_events ORDER BY COALESCE(event_date, created_at) DESC LIMIT 500
  `;
}

export async function listPublishedAdminEvents(limit = 50): Promise<AdminEventRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminEventRow[]>`
    SELECT * FROM epm_admin_events
    WHERE status = 'published'
    ORDER BY COALESCE(event_date, created_at) DESC
    LIMIT ${limit}
  `;
}

function toDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createAdminEvent(input: AdminEventInput): Promise<AdminEventRow> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminEventRow[]>`
    INSERT INTO epm_admin_events
      (title, description, event_date, end_date, location, image_url, registration_link, featured, status)
    VALUES
      (${input.title}, ${input.description}, ${toDate(input.eventDate)}, ${toDate(input.endDate)},
       ${input.location}, ${input.imageUrl}, ${input.registrationLink}, ${input.featured}, ${input.status})
    RETURNING *
  `;
  return rows[0];
}

export async function updateAdminEvent(id: string, input: AdminEventInput): Promise<AdminEventRow | null> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminEventRow[]>`
    UPDATE epm_admin_events SET
      title = ${input.title},
      description = ${input.description},
      event_date = ${toDate(input.eventDate)},
      end_date = ${toDate(input.endDate)},
      location = ${input.location},
      image_url = ${input.imageUrl},
      registration_link = ${input.registrationLink},
      featured = ${input.featured},
      status = ${input.status},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] ?? null;
}

export async function deleteAdminEvent(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_events WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Videos ─────────────────────────────────────────────────────────── */

export async function listAdminVideos(): Promise<AdminVideoRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminVideoRow[]>`
    SELECT * FROM epm_admin_videos ORDER BY sort_order ASC, created_at DESC LIMIT 200
  `;
}

export async function listVisibleAdminVideos(limit = 50): Promise<AdminVideoRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminVideoRow[]>`
    SELECT * FROM epm_admin_videos WHERE visible = TRUE
    ORDER BY featured DESC, sort_order ASC, created_at DESC
    LIMIT ${limit}
  `;
}

export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([A-Za-z0-9_-]{11})/,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  if (/^[A-Za-z0-9_-]{11}$/.test(url)) return url;
  return null;
}

export async function createAdminVideo(input: {
  youtubeId: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  visible: boolean;
}): Promise<AdminVideoRow> {
  await ensureAdminSchema();
  const thumbnail = `https://i.ytimg.com/vi/${input.youtubeId}/hqdefault.jpg`;
  const rows = await getSql()<AdminVideoRow[]>`
    INSERT INTO epm_admin_videos (youtube_id, title, description, category, thumbnail, featured, visible)
    VALUES (${input.youtubeId}, ${input.title}, ${input.description}, ${input.category},
            ${thumbnail}, ${input.featured}, ${input.visible})
    RETURNING *
  `;
  return rows[0];
}

export async function updateAdminVideo(
  id: string,
  input: { youtubeId: string; title: string; description: string; category: string; featured: boolean; visible: boolean },
): Promise<AdminVideoRow | null> {
  await ensureAdminSchema();
  const thumbnail = `https://i.ytimg.com/vi/${input.youtubeId}/hqdefault.jpg`;
  const rows = await getSql()<AdminVideoRow[]>`
    UPDATE epm_admin_videos SET
      youtube_id = ${input.youtubeId},
      title = ${input.title},
      description = ${input.description},
      category = ${input.category},
      thumbnail = ${thumbnail},
      featured = ${input.featured},
      visible = ${input.visible},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] ?? null;
}

export async function deleteAdminVideo(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_videos WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Gallery ────────────────────────────────────────────────────────── */

export async function listAdminGallery(): Promise<AdminGalleryRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminGalleryRow[]>`
    SELECT * FROM epm_admin_gallery ORDER BY sort_order ASC, created_at DESC LIMIT 500
  `;
}

export async function listVisibleAdminGallery(limit = 200): Promise<AdminGalleryRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminGalleryRow[]>`
    SELECT * FROM epm_admin_gallery WHERE visible = TRUE
    ORDER BY featured DESC, sort_order ASC, created_at DESC
    LIMIT ${limit}
  `;
}

export async function createAdminGalleryImage(input: {
  album: string;
  imageUrl: string;
  caption: string;
  altText: string;
  featured: boolean;
  visible: boolean;
}): Promise<AdminGalleryRow> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminGalleryRow[]>`
    INSERT INTO epm_admin_gallery (album, image_url, caption, alt_text, featured, visible)
    VALUES (${input.album}, ${input.imageUrl}, ${input.caption}, ${input.altText}, ${input.featured}, ${input.visible})
    RETURNING *
  `;
  return rows[0];
}

export async function deleteAdminGalleryImage(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_gallery WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function setAdminGalleryVisibility(id: string, visible: boolean): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`UPDATE epm_admin_gallery SET visible = ${visible} WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Announcements ──────────────────────────────────────────────────── */

export async function listAdminAnnouncements(): Promise<AdminAnnouncementRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminAnnouncementRow[]>`
    SELECT * FROM epm_admin_announcements ORDER BY updated_at DESC LIMIT 200
  `;
}

/** Live announcements: active and inside their display window. */
export async function listActiveAnnouncements(): Promise<AdminAnnouncementRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminAnnouncementRow[]>`
    SELECT * FROM epm_admin_announcements
    WHERE active = TRUE
      AND (start_at IS NULL OR start_at <= NOW())
      AND (end_at IS NULL OR end_at >= NOW())
    ORDER BY CASE priority WHEN 'important' THEN 0 ELSE 1 END, updated_at DESC
    LIMIT 20
  `;
}

export async function createAdminAnnouncement(input: {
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
}): Promise<AdminAnnouncementRow> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminAnnouncementRow[]>`
    INSERT INTO epm_admin_announcements
      (title, message, image_url, cta_label, cta_url, display_type, priority, start_at, end_at, active)
    VALUES (${input.title}, ${input.message}, ${input.imageUrl}, ${input.ctaLabel}, ${input.ctaUrl},
            ${input.displayType}, ${input.priority}, ${toDate(input.startAt)}, ${toDate(input.endAt)}, ${input.active})
    RETURNING *
  `;
  return rows[0];
}

export async function updateAdminAnnouncement(
  id: string,
  input: {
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
  },
): Promise<AdminAnnouncementRow | null> {
  await ensureAdminSchema();
  const rows = await getSql()<AdminAnnouncementRow[]>`
    UPDATE epm_admin_announcements SET
      title = ${input.title},
      message = ${input.message},
      image_url = ${input.imageUrl},
      cta_label = ${input.ctaLabel},
      cta_url = ${input.ctaUrl},
      display_type = ${input.displayType},
      priority = ${input.priority},
      start_at = ${toDate(input.startAt)},
      end_at = ${toDate(input.endAt)},
      active = ${input.active},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] ?? null;
}

export async function deleteAdminAnnouncement(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_announcements WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Settings (key/JSONB) ───────────────────────────────────────────── */

async function ensureAdminSettingsSchema(): Promise<void> {
  await ensureSchemaOnce("admin-settings", async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS epm_admin_settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE epm_admin_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
  });
}

export async function getSetting<T>(key: string): Promise<T | null> {
  await ensureAdminSettingsSchema();
  const rows = await getSql()<{ value: T }[]>`
    SELECT value FROM epm_admin_settings WHERE key = ${key} LIMIT 1
  `;
  return rows[0] ? deserializeSettingValue(rows[0].value) as T : null;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await ensureAdminSettingsSchema();
  await getSql()`
    INSERT INTO epm_admin_settings (key, value, updated_at)
    VALUES (${key}, ${JSON.stringify(value)}::jsonb, NOW())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
  `;
}

export async function setSettingsAtomically(settings: { key: string; value: unknown }[]): Promise<void> {
  if (settings.length === 0) return;
  await ensureAdminSettingsSchema();
  const sql = getSql();
  await sql.begin(async (transaction) => {
    for (const { key, value } of settings) {
      await transaction`
        INSERT INTO epm_admin_settings (key, value, updated_at)
        VALUES (${key}, ${JSON.stringify(value)}::jsonb, NOW())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
      `;
    }
  });
}

export async function listSettings(): Promise<{ key: string; value: unknown; updated_at: Date }[]> {
  await ensureAdminSettingsSchema();
  const rows = await getSql()<{ key: string; value: unknown; updated_at: Date }[]>`
    SELECT key, value, updated_at FROM epm_admin_settings ORDER BY key
  `;
  return rows.map((row) => ({ ...row, value: deserializeSettingValue(row.value) }));
}

/* ── Product overrides ──────────────────────────────────────────────── */

export interface ProductOverrideRow {
  product_id: string;
  description: string | null;
  price: number | null;
  is_active: boolean | null;
  cover_image: string | null;
  updated_at: Date;
}

export async function listProductOverrides(): Promise<ProductOverrideRow[]> {
  await ensureAdminSchema();
  return await getSql()<ProductOverrideRow[]>`
    SELECT product_id, description, price, is_active, cover_image, updated_at
    FROM epm_product_overrides
  `;
}

export async function upsertProductOverride(input: {
  productId: string;
  description: string | null;
  price: number | null;
  isActive: boolean | null;
  coverImage?: string | null;
}): Promise<ProductOverrideRow> {
  await ensureAdminSchema();
  const rows = await getSql()<ProductOverrideRow[]>`
    INSERT INTO epm_product_overrides (product_id, description, price, is_active, cover_image, updated_at)
    VALUES (${input.productId}, ${input.description}, ${input.price}, ${input.isActive}, ${input.coverImage ?? null}, NOW())
    ON CONFLICT (product_id) DO UPDATE SET
      description = EXCLUDED.description,
      price = EXCLUDED.price,
      is_active = EXCLUDED.is_active,
      cover_image = CASE WHEN ${input.coverImage !== undefined} THEN EXCLUDED.cover_image ELSE epm_product_overrides.cover_image END,
      updated_at = NOW()
    RETURNING *
  `;
  return rows[0];
}

/* ── Media library ──────────────────────────────────────────────────── */

export interface AdminMediaRow {
  id: string;
  filename: string;
  mime_type: string;
  byte_size: number;
  created_at: Date;
}

const MAX_MEDIA_BYTES = 3 * 1024 * 1024;

export async function saveAdminMedia(input: {
  filename: string;
  mimeType: string;
  data: Buffer;
}): Promise<AdminMediaRow> {
  await ensureAdminSchema();
  if (input.data.byteLength > MAX_MEDIA_BYTES) {
    throw new Error("Image exceeds the 3 MB upload limit.");
  }
  const rows = await getSql()<AdminMediaRow[]>`
    INSERT INTO epm_admin_media (filename, mime_type, byte_size, data)
    VALUES (${input.filename.slice(0, 200)}, ${input.mimeType}, ${input.data.byteLength}, ${input.data})
    RETURNING id, filename, mime_type, byte_size, created_at
  `;
  return rows[0];
}

export async function getAdminMediaData(id: string): Promise<{ data: Buffer; mimeType: string } | null> {
  await ensureAdminSchema();
  const rows = await getSql()<{ data: Buffer; mime_type: string }[]>`
    SELECT data, mime_type FROM epm_admin_media WHERE id = ${id} LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  return { data: Buffer.from(row.data), mimeType: row.mime_type };
}

export async function listAdminMedia(): Promise<AdminMediaRow[]> {
  await ensureAdminSchema();
  return await getSql()<AdminMediaRow[]>`
    SELECT id, filename, mime_type, byte_size, created_at
    FROM epm_admin_media ORDER BY created_at DESC LIMIT 200
  `;
}

export async function deleteAdminMedia(id: string): Promise<boolean> {
  await ensureAdminSchema();
  const rows = await getSql()`DELETE FROM epm_admin_media WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ── Dashboard overview + purchase records ──────────────────────────── */

export interface PurchaseRecordRow {
  reference: string;
  product_id: string;
  state: string;
  issued_at: Date;
  consumed_at: Date | null;
  expires_at: Date;
}

export async function listPurchaseRecords(limit = 20): Promise<PurchaseRecordRow[]> {
  try {
    await ensureDownloadTicketSchema();
    return await getSql()<PurchaseRecordRow[]>`
      SELECT reference, product_id, state, issued_at, consumed_at, expires_at
      FROM epm_download_tickets
      ORDER BY issued_at DESC
      LIMIT ${limit}
    `;
  } catch {
    return [];
  }
}

export interface VerifiedOrderRow {
  reference: string; email: string; customer_name: string; product_id: string; product_title: string;
  amount: number; currency: "GHS"; status: "success"; paid_at: Date; created_at: Date;
}

export async function upsertVerifiedOrder(input: {
  reference: string; email: string; customerName: string; productId: string; productTitle: string;
  amount: number; paidAt: Date; metadata?: unknown;
}): Promise<void> {
  await ensureAdminSchema();
  await getSql()`
    INSERT INTO epm_paystack_orders
      (reference, email, customer_name, product_id, product_title, amount, currency, status, paid_at, metadata, updated_at)
    VALUES
      (${input.reference}, ${input.email}, ${input.customerName}, ${input.productId}, ${input.productTitle}, ${input.amount}, 'GHS', 'success', ${input.paidAt}, ${JSON.stringify(input.metadata ?? {})}::jsonb, NOW())
    ON CONFLICT (reference) DO UPDATE SET
      email = EXCLUDED.email, customer_name = EXCLUDED.customer_name, product_id = EXCLUDED.product_id,
      product_title = EXCLUDED.product_title, amount = EXCLUDED.amount, paid_at = EXCLUDED.paid_at, metadata = EXCLUDED.metadata, updated_at = NOW()
  `;
}

export async function listVerifiedOrders(input: { page?: number; pageSize?: number; search?: string } = {}) {
  await ensureAdminSchema();
  const pageSize = Math.min(Math.max(input.pageSize ?? 20, 1), 100);
  const page = Math.max(input.page ?? 1, 1);
  const offset = (page - 1) * pageSize;
  const search = (input.search ?? '').trim();
  const pattern = `%${search}%`;
  const condition = search ? getSql()`reference ILIKE ${pattern} OR email ILIKE ${pattern} OR product_title ILIKE ${pattern}` : getSql()`TRUE`;
  const sql = getSql();
  const [rows, count] = await Promise.all([
    sql<VerifiedOrderRow[]>`SELECT reference, email, customer_name, product_id, product_title, amount, currency, status, paid_at, created_at FROM epm_paystack_orders WHERE ${condition} ORDER BY paid_at DESC LIMIT ${pageSize} OFFSET ${offset}`,
    sql<{ total: string }[]>`SELECT COUNT(*)::TEXT AS total FROM epm_paystack_orders WHERE ${condition}`,
  ]);
  const total = Number(count[0]?.total ?? 0);
  return { rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export interface PurchaseStats {
  total: number;
  completed: number;
  active: number;
  available: boolean;
}

export async function getPurchaseStats(): Promise<PurchaseStats> {
  try {
    await ensureDownloadTicketSchema();
    const rows = await getSql()<{ total: string; completed: string; active: string }[]>`
      SELECT
        COUNT(*)::TEXT AS total,
        COUNT(*) FILTER (WHERE state = 'consumed')::TEXT AS completed,
        COUNT(*) FILTER (WHERE state <> 'consumed' AND expires_at > NOW())::TEXT AS active
      FROM epm_download_tickets
    `;
    const row = rows[0];
    return {
      total: Number(row?.total ?? 0),
      completed: Number(row?.completed ?? 0),
      active: Number(row?.active ?? 0),
      available: true,
    };
  } catch {
    return { total: 0, completed: 0, active: 0, available: false };
  }
}

export interface AdminOverviewStats {
  posts: { total: number; published: number; drafts: number; scheduled: number };
  events: { total: number; published: number; upcoming: number };
  videos: { total: number; visible: number };
  gallery: { total: number; visible: number; albums: number };
  announcements: { total: number; active: number };
  products: { total: number };
  purchases: PurchaseStats;
  media: { total: number };
}

export async function getAdminOverviewStats(productCount: number): Promise<AdminOverviewStats> {
  await ensureOverviewSchema();
  const [posts, events, videos, gallery, announcements, media, purchases] = await Promise.all([
    getSql()<{ total: string; published: string; drafts: string; scheduled: string }[]>`
      SELECT
        COUNT(*)::TEXT AS total,
        COUNT(*) FILTER (WHERE status = 'published')::TEXT AS published,
        COUNT(*) FILTER (WHERE status = 'draft')::TEXT AS drafts,
        COUNT(*) FILTER (WHERE status = 'scheduled')::TEXT AS scheduled
      FROM epm_admin_posts
    `,
    getSql()<{ total: string; published: string; upcoming: string }[]>`
      SELECT
        COUNT(*)::TEXT AS total,
        COUNT(*) FILTER (WHERE status = 'published')::TEXT AS published,
        COUNT(*) FILTER (WHERE status = 'published' AND event_date > NOW())::TEXT AS upcoming
      FROM epm_admin_events
    `,
    getSql()<{ total: string; visible: string }[]>`
      SELECT COUNT(*)::TEXT AS total, COUNT(*) FILTER (WHERE visible)::TEXT AS visible
      FROM epm_admin_videos
    `,
    getSql()<{ total: string; visible: string; albums: string }[]>`
      SELECT COUNT(*)::TEXT AS total,
        COUNT(*) FILTER (WHERE visible)::TEXT AS visible,
        COUNT(DISTINCT album)::TEXT AS albums
      FROM epm_admin_gallery
    `,
    getSql()<{ total: string; active: string }[]>`
      SELECT COUNT(*)::TEXT AS total,
        COUNT(*) FILTER (WHERE active AND (start_at IS NULL OR start_at <= NOW()) AND (end_at IS NULL OR end_at >= NOW()))::TEXT AS active
      FROM epm_admin_announcements
    `,
    getSql()<{ total: string }[]>`SELECT COUNT(*)::TEXT AS total FROM epm_admin_media`,
    getPurchaseStats(),
  ]);
  return {
    posts: {
      total: Number(posts[0]?.total ?? 0),
      published: Number(posts[0]?.published ?? 0),
      drafts: Number(posts[0]?.drafts ?? 0),
      scheduled: Number(posts[0]?.scheduled ?? 0),
    },
    events: {
      total: Number(events[0]?.total ?? 0),
      published: Number(events[0]?.published ?? 0),
      upcoming: Number(events[0]?.upcoming ?? 0),
    },
    videos: {
      total: Number(videos[0]?.total ?? 0),
      visible: Number(videos[0]?.visible ?? 0),
    },
    gallery: {
      total: Number(gallery[0]?.total ?? 0),
      visible: Number(gallery[0]?.visible ?? 0),
      albums: Number(gallery[0]?.albums ?? 0),
    },
    announcements: {
      total: Number(announcements[0]?.total ?? 0),
      active: Number(announcements[0]?.active ?? 0),
    },
    products: { total: productCount },
    purchases,
    media: { total: Number(media[0]?.total ?? 0) },
  };
}
