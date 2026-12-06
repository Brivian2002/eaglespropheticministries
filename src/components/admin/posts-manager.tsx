"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { MediaPicker } from "@/components/admin/media-picker";
import {
  adminFetch,
  ErrorNote,
  formatDateTime,
  StatusBadge,
  toDateInputValue,
} from "@/components/admin/ui-bits";

interface AdminPost {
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

const CATEGORY_OPTIONS = ["blog", "biblestudies", "prophecy", "endtimes", "church", "spiritualgrowth", "events", "announcement"];
const TAG_SUGGESTIONS = ["prophetic", "endtimes", "faith", "prayer", "teaching", "revival", "second-coming", "holiness"];

interface PostFormState {
  id?: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  category: string;
  labels: string[];
  tags: string[];
  featuredImage: string;
  author: string;
  status: "draft" | "published" | "scheduled";
  seoTitle: string;
  seoDescription: string;
  publishedAt: string;
}

const EMPTY_FORM: PostFormState = {
  title: "",
  slug: "",
  content: "",
  summary: "",
  category: "blog",
  labels: [],
  tags: [],
  featuredImage: "",
  author: "Eagles Prophetic Ministries",
  status: "draft",
  seoTitle: "",
  seoDescription: "",
  publishedAt: "",
};

export function PostsManager() {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "scheduled">("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [form, setForm] = useState<PostFormState>(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ posts: AdminPost[] }>("/api/admin/posts");
    if (result.ok) {
      setPosts(result.data.posts);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(
    () =>
      posts.filter((post) => {
        if (statusFilter !== "all" && post.status !== statusFilter) return false;
        if (!query.trim()) return true;
        const needle = query.trim().toLowerCase();
        return post.title.toLowerCase().includes(needle) || post.slug.includes(needle);
      }),
    [posts, query, statusFilter],
  );

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, publishedAt: "" });
    setFormError("");
    setEditorOpen(true);
  };

  const postToForm = (post: AdminPost): PostFormState => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    summary: post.summary,
    category: post.category || "blog",
    labels: post.labels ?? [],
    tags: post.tags ?? [],
    featuredImage: post.featured_image ?? "",
    author: post.author,
    status: post.status,
    seoTitle: post.seo_title ?? "",
    seoDescription: post.seo_description ?? "",
    publishedAt: toDateInputValue(post.published_at),
  });

  const openEdit = (post: AdminPost) => {
    setForm(postToForm(post));
    setFormError("");
    setEditorOpen(true);
  };

  const openPreview = (post: AdminPost) => {
    setForm(postToForm(post));
    setPreviewOpen(true);
  };

  const save = async () => {
    setFormError("");
    if (!form.title.trim()) {
      setFormError("A title is required.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      content: form.content,
      summary: form.summary,
      category: form.category,
      labels: form.labels,
      tags: form.tags,
      featuredImage: form.featuredImage || undefined,
      author: form.author,
      status: form.status,
      seoTitle: form.seoTitle || undefined,
      seoDescription: form.seoDescription || undefined,
      publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : undefined,
    };
    const result = form.id
      ? await adminFetch(`/api/admin/posts/${form.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : await adminFetch("/api/admin/posts", { method: "POST", body: JSON.stringify(payload) });
    if (result.ok) {
      setEditorOpen(false);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(false);
  };

  const quickSetStatus = async (post: AdminPost, status: PostFormState["status"]) => {
    const result = await adminFetch(`/api/admin/posts/${post.id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: post.title,
        slug: post.slug,
        content: post.content,
        summary: post.summary,
        category: post.category,
        labels: post.labels,
        tags: post.tags,
        featuredImage: post.featured_image ?? undefined,
        author: post.author,
        status,
        seoTitle: post.seo_title ?? undefined,
        seoDescription: post.seo_description ?? undefined,
        publishedAt: status === "scheduled" && post.published_at ? post.published_at : undefined,
      }),
    });
    if (result.ok) await load();
    else setError(result.error);
  };

  const remove = async (post: AdminPost) => {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    const result = await adminFetch(`/api/admin/posts/${post.id}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  const toggleTag = (tag: string) => {
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag) ? current.tags.filter((item) => item !== tag) : [...current.tags, tag],
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Blog &amp; Teachings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Published posts appear instantly on the Teachings page and homepage, alongside the Blogger archive.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> New post
          </Button>
        </div>
      </div>

      <ErrorNote message={error} />

      <Card className="rounded-xl border-border">
        <CardContent className="p-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search posts…"
                className="w-56 pl-8"
              />
            </div>
            <div className="flex gap-1">
              {(["all", "published", "draft", "scheduled"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    statusFilter === value
                      ? "bg-royal text-white dark:bg-royal dark:text-gold"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading posts…
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {posts.length === 0
                ? "No dashboard posts yet. Create your first article — it will appear on the website immediately after publishing."
                : "No posts match the current filters."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-3">Article</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Updated</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((post) => (
                    <tr key={post.id} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3">
                          {post.featured_image && (
                            <span className="relative h-9 w-14 shrink-0 overflow-hidden rounded-md border border-border">
                              <Image src={post.featured_image} alt="" fill sizes="56px" className="object-cover" unoptimized={post.featured_image.startsWith("/api/")} />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{post.title}</p>
                            <p className="truncate text-xs text-muted-foreground">/teachings/{post.slug} · {post.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3"><StatusBadge status={post.status} /></td>
                      <td className="py-2.5 pr-3 text-xs text-muted-foreground">{formatDateTime(post.updated_at)}</td>
                      <td className="py-2.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" title="Preview" onClick={() => openPreview(post)} aria-label={`Preview ${post.title}`}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={() => openEdit(post)} aria-label={`Edit ${post.title}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {post.status !== "published" ? (
                            <Button variant="ghost" size="sm" className="h-8 text-xs text-emerald-700 dark:text-emerald-400" onClick={() => void quickSetStatus(post, "published")}>
                              Publish
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => void quickSetStatus(post, "draft")}>
                              Unpublish
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" title="Delete" onClick={() => void remove(post)} aria-label={`Delete ${post.title}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Editor dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit article" : "New article"}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <ErrorNote message={formError} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="post-title">Title</Label>
                <Input
                  id="post-title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                      slug: current.id ? current.slug : event.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, "")
                        .trim()
                        .replace(/\s+/g, "-"),
                    }))
                  }
                  placeholder="Article title"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="post-slug">URL slug</Label>
                <Input
                  id="post-slug"
                  value={form.slug}
                  onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))}
                  placeholder="auto-generated-from-title"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>Short excerpt</Label>
              <Textarea
                value={form.summary}
                onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="One or two sentences shown in listings and search results."
                rows={2}
                className="mt-1"
              />
            </div>

            <div>
              <Label>Content</Label>
              <RichTextEditor
                value={form.content}
                onChange={(html) => setForm((current) => ({ ...current, content: html }))}
                onInsertImage={() => setPickerOpen(true)}
                placeholder="Write the article… use the toolbar for headings, quotes, Bible references, images, and YouTube embeds."
                className="mt-1"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="post-category">Category</Label>
                <select
                  id="post-category"
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="post-author">Author</Label>
                <Input
                  id="post-author"
                  value={form.author}
                  onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>Tags</Label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TAG_SUGGESTIONS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      form.tags.includes(tag)
                        ? "border-gold bg-gold/15 text-gold-dark dark:text-gold"
                        : "border-border text-muted-foreground hover:border-gold/50"
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="post-status">Status</Label>
                <select
                  id="post-status"
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as PostFormState["status"] }))}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Publish now</option>
                  <option value="scheduled">Schedule</option>
                </select>
              </div>
              {form.status === "scheduled" && (
                <div>
                  <Label htmlFor="post-when">Publish at</Label>
                  <Input
                    id="post-when"
                    type="datetime-local"
                    value={form.publishedAt}
                    onChange={(event) => setForm((current) => ({ ...current, publishedAt: event.target.value }))}
                    className="mt-1"
                  />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="post-seo-title">SEO title</Label>
                <Input
                  id="post-seo-title"
                  value={form.seoTitle}
                  onChange={(event) => setForm((current) => ({ ...current, seoTitle: event.target.value }))}
                  placeholder="Defaults to the article title"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="post-seo-desc">SEO description</Label>
                <Textarea
                  id="post-seo-desc"
                  value={form.seoDescription}
                  onChange={(event) => setForm((current) => ({ ...current, seoDescription: event.target.value }))}
                  placeholder="Defaults to the short excerpt"
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>Featured image</Label>
              <div className="mt-1 flex items-center gap-3">
                {form.featuredImage ? (
                  <span className="relative h-16 w-24 overflow-hidden rounded-lg border border-border">
                    <Image src={form.featuredImage} alt="Featured image preview" fill sizes="96px" className="object-cover" unoptimized={form.featuredImage.startsWith("/api/")} />
                  </span>
                ) : (
                  <span className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                    No image
                  </span>
                )}
                <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                  Choose from library
                </Button>
                {form.featuredImage && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setForm((current) => ({ ...current, featuredImage: "" }))}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving} className="bg-royal text-white hover:bg-royal-light">
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : "Save article"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => setForm((current) => ({ ...current, featuredImage: url }))}
      />

      {/* Preview dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Preview — {form.title || "current editor content"}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[65vh] overflow-y-auto pr-1">
            {form.featuredImage && (
              <div className="relative mb-4 aspect-video overflow-hidden rounded-xl">
                <Image src={form.featuredImage} alt="" fill sizes="768px" className="object-cover" unoptimized={form.featuredImage.startsWith("/api/")} />
              </div>
            )}
            <h2 className="mb-2 font-[var(--font-playfair)] text-2xl font-bold">{form.title}</h2>
            {form.summary && <p className="mb-4 text-sm text-muted-foreground">{form.summary}</p>}
            <div
              className="prose prose-sm sm:prose-base dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: form.content || "<p>Nothing to preview yet.</p>" }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            This is how the article body renders on the website.{" "}
            <Link href="/teachings" target="_blank" className="underline underline-offset-2">
              Open the live teachings page
            </Link>
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
