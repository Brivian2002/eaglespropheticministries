"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminFetch, ErrorNote, StatusBadge, formatDateTime } from "@/components/admin/ui-bits";

interface AdminVideo {
  id: string;
  youtube_id: string;
  title: string;
  description: string;
  category: string;
  thumbnail: string | null;
  featured: boolean;
  visible: boolean;
  created_at: string;
}

interface VideoForm {
  id?: string;
  youtubeUrl: string;
  title: string;
  description: string;
  category: string;
  featured: boolean;
  visible: boolean;
}

const EMPTY: VideoForm = { youtubeUrl: "", title: "", description: "", category: "message", featured: false, visible: true };

export function VideosManager() {
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<VideoForm>(EMPTY);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ videos: AdminVideo[] }>("/api/admin/videos");
    if (result.ok) setVideos(result.data.videos);
    else setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const save = async () => {
    setFormError("");
    if (!form.title.trim()) {
      setFormError("A title is required.");
      return;
    }
    setSaving(true);
    const result = form.id
      ? await adminFetch("/api/admin/videos", { method: "PUT", body: JSON.stringify(form) })
      : await adminFetch("/api/admin/videos", { method: "POST", body: JSON.stringify(form) });
    if (result.ok) {
      setDialogOpen(false);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(false);
  };

  const remove = async (video: AdminVideo) => {
    if (!window.confirm(`Remove “${video.title}” from the website?`)) return;
    const result = await adminFetch(`/api/admin/videos?id=${video.id}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  const toggleVisible = async (video: AdminVideo) => {
    const result = await adminFetch("/api/admin/videos", {
      method: "PUT",
      body: JSON.stringify({
        id: video.id,
        youtubeUrl: `https://www.youtube.com/watch?v=${video.youtube_id}`,
        title: video.title,
        description: video.description,
        category: video.category,
        featured: video.featured,
        visible: !video.visible,
      }),
    });
    if (result.ok) await load();
    else setError(result.error);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Video Manager</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            YouTube messages and clips. Thumbnails are fetched automatically; featured videos appear on the homepage.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => { setForm(EMPTY); setFormError(""); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Add video
          </Button>
        </div>
      </div>

      <ErrorNote message={error} />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading videos…</div>
      ) : videos.length === 0 ? (
        <Card className="rounded-xl border-border"><CardContent className="p-10 text-center text-sm text-muted-foreground">
          No videos yet. Add a YouTube link — the live channel feed still shows on the Media page.
        </CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {videos.map((video) => (
            <Card key={video.id} className="overflow-hidden rounded-xl border-border">
              <div className="relative aspect-video bg-muted">
                {video.thumbnail && (
                  <Image src={video.thumbnail} alt={video.title} fill sizes="320px" className="object-cover" />
                )}
                <span className="absolute left-2 top-2"><StatusBadge status={video.visible ? "published" : "off"} /></span>
              </div>
              <CardContent className="p-4">
                <h3 className="line-clamp-2 text-sm font-semibold text-foreground">{video.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{video.category} · added {formatDateTime(video.created_at)}</p>
                <div className="mt-3 flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <a href={`https://www.youtube.com/watch?v=${video.youtube_id}`} target="_blank" rel="noopener noreferrer" aria-label="Open on YouTube"><ExternalLink className="h-4 w-4" /></a>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      setFormError("");
                      setForm({ id: video.id, youtubeUrl: `https://www.youtube.com/watch?v=${video.youtube_id}`, title: video.title, description: video.description, category: video.category, featured: video.featured, visible: video.visible });
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => void toggleVisible(video)}>
                    {video.visible ? "Hide" : "Show"}
                  </Button>
                  <Button variant="ghost" size="icon" className="ml-auto h-8 w-8 text-red-600" onClick={() => void remove(video)} aria-label={`Delete ${video.title}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{form.id ? "Edit video" : "Add YouTube video"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <ErrorNote message={formError} />
            <div>
              <Label htmlFor="video-url">YouTube URL</Label>
              <Input id="video-url" value={form.youtubeUrl} onChange={(event) => setForm((c) => ({ ...c, youtubeUrl: event.target.value }))} placeholder="https://www.youtube.com/watch?v=…" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="video-title">Title</Label>
              <Input id="video-title" value={form.title} onChange={(event) => setForm((c) => ({ ...c, title: event.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="video-desc">Description</Label>
              <Textarea id="video-desc" value={form.description} onChange={(event) => setForm((c) => ({ ...c, description: event.target.value }))} rows={3} className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="video-category">Category</Label>
                <Input id="video-category" value={form.category} onChange={(event) => setForm((c) => ({ ...c, category: event.target.value }))} className="mt-1" />
              </div>
              <div className="space-y-2 pt-5">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(event) => setForm((c) => ({ ...c, featured: event.target.checked }))} /> Featured on homepage</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.visible} onChange={(event) => setForm((c) => ({ ...c, visible: event.target.checked }))} /> Visible on site</label>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving} className="bg-royal text-white hover:bg-royal-light">
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : "Save video"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
