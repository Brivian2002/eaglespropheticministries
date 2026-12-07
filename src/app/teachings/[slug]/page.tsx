import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar, User, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchBloggerPostBySlug, fetchAllPostSlugs, stripHtml, type BlogPost } from "@/lib/blogger-feed";
import { getHashtagStyle } from "@/lib/content-classifier";
import { getAdminPostBySlug, listPublishedAdminPosts } from "@/lib/admin-db";
import type { AdminPostRow } from "@/lib/admin-db";

const BASE_URL = "https://eaglespropheticministries.vercel.app";

// ISR: revalidate every hour
export const revalidate = 3600;

/** Maps a dashboard-managed post row onto the shared BlogPost shape. */
function adminRowToBlogPost(row: AdminPostRow): BlogPost {
  return {
    id: `admin-${row.id}`,
    title: row.title,
    content: row.content,
    summary: row.summary || stripHtml(row.content),
    // Optional dashboard SEO overrides ride along in the shared shape.
    ...(row.seo_title ? { seoTitle: row.seo_title } : {}),
    ...(row.seo_description ? { seoDescription: row.seo_description } : {}),
    published: (row.published_at ?? row.created_at).toISOString(),
    updated: row.updated_at.toISOString(),
    url: `/teachings/${row.slug}`,
    slug: row.slug,
    thumbnail: row.featured_image,
    labels: row.labels,
    author: row.author,
  };
}

async function resolvePost(slug: string): Promise<BlogPost | null> {
  try {
    const bloggerPost = await fetchBloggerPostBySlug(slug);
    if (bloggerPost) return bloggerPost;
  } catch {
    // Retain legacy published posts when the public Blogger feed is unreachable.
  }
  try {
    const internal = await getAdminPostBySlug(slug);
    if (internal && internal.status === "published") {
      return adminRowToBlogPost(internal);
    }
  } catch {
    // Legacy Postgres is an optional fallback; Blogger remains the content source of truth.
  }
  return null;
}

export async function generateStaticParams() {
  const slugs = new Set<string>();
  try {
    (await fetchAllPostSlugs()).forEach((slug) => slugs.add(slug));
  } catch {
    // Blogger slugs are optional when the feed is unreachable; dynamic rendering covers them.
  }
  try {
    (await listPublishedAdminPosts(500)).forEach((row) => slugs.add(row.slug));
  } catch {
    // Dashboard posts are optional at build time; they render on demand.
  }
  return Array.from(slugs).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await resolvePost(slug);

  if (!post) {
    return { title: "Post Not Found" };
  }

  const description =
    (post as BlogPost & { seoDescription?: string }).seoDescription || stripHtml(post.content, 160);
  const seoTitle =
    (post as BlogPost & { seoTitle?: string }).seoTitle || `${post.title} — Eagles Prophetic Ministries`;

  return {
    title: seoTitle,
    description,
    authors: [{ name: post.author || "Eagles Prophetic Ministries" }],
    alternates: { canonical: `${BASE_URL}/teachings/${post.slug}` },
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.published,
      authors: [post.author || "Eagles Prophetic Ministries"],
      url: `${BASE_URL}/teachings/${post.slug}`,
      ...(post.thumbnail
        ? { images: [{ url: post.thumbnail, width: 1600, height: 900 }] }
        : {}),
    },
  };
}

/**
 * Upgrades any Blogger image URLs in the HTML content to high-res.
 */
function upgradeContentImages(html: string): string {
  return html
    .replace(/\/s\d+(-[a-z])?\//g, "/s1600/")
    .replace(/\/w\d+(-h\d+)?\//g, "/s1600/")
    .replace(/=[sw]\d+(-h\d+)?$/gi, "=s1600");
}

function processContent(html: string): string {
  let processed = upgradeContentImages(html);
  processed = processed.replace(
    /<img([^>]*)>/gi,
    (match, attrs) => {
      if (!attrs.includes("class=")) {
        return `<img${attrs} class="w-full h-auto rounded-lg my-4" />`;
      }
      return match;
    }
  );
  processed = processed.replace(
    /<blockquote([^>]*)>/gi,
    '<blockquote$1 class="border-l-4 border-gold pl-4 my-4 italic text-muted-foreground">'
  );
  return processed;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await resolvePost(slug);

  if (!post) {
    notFound();
  }

  const categoryLabel =
    post.labels && post.labels.length > 0 ? post.labels[0] : "Post";
  const style = getHashtagStyle(categoryLabel);
  const processedContent = processContent(post.content || "");
  const description = stripHtml(post.content, 160);

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    datePublished: post.published,
    dateModified: post.updated || post.published,
    author: {
      "@type": "Person",
      name: post.author || "Eagles Prophetic Ministries",
    },
    publisher: {
      "@type": "Organization",
      name: "Eagles Prophetic Ministries",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/images/Ministrylogo.jpg`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${BASE_URL}/teachings/${post.slug}`,
    },
    ...(post.thumbnail ? { image: post.thumbnail } : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Teachings", item: `${BASE_URL}/teachings` },
      { "@type": "ListItem", position: 3, name: post.title },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <article className="max-w-3xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground -ml-2 mb-6"
          asChild
        >
          <Link href="/teachings">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Teachings
          </Link>
        </Button>

        {/* Category Badge */}
        <div className="mb-4">
          <Badge
            variant="outline"
            className={`${style.badge.bg} ${style.badge.text} ${style.badge.border} text-[10px] uppercase tracking-wider border font-medium`}
          >
            {style.label}
          </Badge>
        </div>

        {/* Title */}
        <h1 className="text-2xl md:text-4xl font-bold font-[var(--font-playfair)] text-foreground leading-tight mb-6">
          {post.title}
        </h1>

        {/* Meta Info */}
        <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 border-b border-border text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(post.published)}
          </span>
          <span className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" />
            {post.author || "Eagles Prophetic Ministries"}
          </span>
          {post.updated !== post.published && (
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Updated {formatDate(post.updated)}
            </span>
          )}
        </div>

        {/* Featured Image */}
        {post.thumbnail && (
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl mb-8 bg-muted">
            <Image
              src={post.thumbnail}
              alt={post.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 720px"
              quality={100}
              unoptimized
              priority
            />
          </div>
        )}

        {/* Post Content — server-rendered HTML */}
        <div
          className="prose prose-lg max-w-none
            prose-headings:font-[var(--font-playfair)] prose-headings:text-foreground
            prose-p:text-foreground/90 prose-p:leading-relaxed
            prose-a:text-royal prose-a:no-underline hover:prose-a:underline
            prose-img:rounded-lg prose-img:my-4
            prose-blockquote:border-l-gold
            prose-strong:text-foreground
            [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_img]:my-4
            [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-lg [&_iframe]:my-6
            [&_a]:text-royal [&_a]:hover:underline
          "
          dangerouslySetInnerHTML={{ __html: processedContent }}
        />

        {/* Bottom spacer */}
        <div className="h-12" />
      </article>
    </>
  );
}
