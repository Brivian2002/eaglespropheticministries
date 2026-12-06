"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Eye, EyeOff, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminFetch, ErrorNote } from "@/components/admin/ui-bits";

interface GalleryImage {
  id: string;
  album: string;
  image_url: string;
  caption: string;
  alt_text: string;
  featured: boolean;
  visible: boolean;
}

interface ImageForm {
  album: string;
  imageUrl: string;
  caption: string;
  altText: string;
  featured: boolean;
  visible: boolean;
}

const EMPTY: ImageForm = { album: "Ministry Gallery", imageUrl: "", caption: "", altText: "", featured: false, visible: true };

export function GalleryManager() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ImageForm>(EMPTY);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ images: GalleryImage[] }>("/api/admin/gallery");
    if (result.ok) setImages(result.data.images);
    else setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const albums = useMemo(
    () => Array.from(new Set(images.map((image) => image.album))),
    [images],
  );

  const save = async () => {
    setFormError("");
    if (!form.imageUrl) {
      setFormError("Choose an image from the media library first.");
      return;
    }
    setSaving(true);
    const result = await adminFetch("/api/admin/gallery", { method: "POST", body: JSON.stringify(form) });
    if (result.ok) {
      setDialogOpen(false);
      setForm(EMPTY);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(false);
  };

  const toggleVisible = async (image: GalleryImage) => {
    const result = await adminFetch("/api/admin/gallery", {
      method: "PUT",
      body: JSON.stringify({ id: image.id, visible: !image.visible }),
    });
    if (result.ok) await load();
    else setError(result.error);
  };

  const remove = async (image: GalleryImage) => {
    if (!window.confirm("Remove this photo from the gallery?")) return;
    const result = await adminFetch(`/api/admin/gallery?id=${image.id}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Photo Gallery</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize photos into albums. Visible photos appear on the Media page gallery and homepage highlights.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => { setForm(EMPTY); setFormError(""); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Add photos
          </Button>
        </div>
      </div>

      <ErrorNote message={error} />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading gallery…</div>
      ) : (
        <div className="space-y-5">
          {albums.length === 0 ? (
            <Card className="rounded-xl border-border"><CardContent className="p-10 text-center text-sm text-muted-foreground">
              No photos yet. Upload ministry photographs through the media library and add them to an album.
            </CardContent></Card>
          ) : (
            albums.map((album) => (
              <Card key={album} className="rounded-xl border-border">
                <CardContent className="p-4">
                  <h2 className="text-sm font-semibold text-foreground">{album} <span className="text-xs font-normal text-muted-foreground">({images.filter((image) => image.album === album).length} photos)</span></h2>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {images.filter((image) => image.album === album).map((image) => (
                      <div key={image.id} className={`group relative aspect-square overflow-hidden rounded-lg border ${image.visible ? "border-border" : "border-dashed border-amber-500/50 opacity-70"}`}>
                        <Image src={image.image_url} alt={image.alt_text || image.caption || "Gallery photo"} fill sizes="160px" className="object-cover" unoptimized={image.image_url.startsWith("/api/")} />
                        <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <p className="truncate text-[10px] text-white">{image.caption || image.album}</p>
                        </div>
                        {image.featured && (
                          <span className="absolute left-1 top-1 rounded bg-gold px-1.5 py-0.5 text-[9px] font-bold text-royal-dark">Featured</span>
                        )}
                        <div className="absolute right-1 top-1 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button type="button" onClick={() => void toggleVisible(image)} aria-label={image.visible ? "Hide photo" : "Show photo"} className="rounded bg-black/60 p-1 text-white hover:bg-black/80">
                            {image.visible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </button>
                          <button type="button" onClick={() => void remove(image)} aria-label="Delete photo" className="rounded bg-red-600/80 p-1 text-white hover:bg-red-600">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add gallery photo</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <ErrorNote message={formError} />
            <div>
              <Label htmlFor="gallery-album">Album name</Label>
              <Input id="gallery-album" value={form.album} onChange={(event) => setForm((c) => ({ ...c, album: event.target.value }))} className="mt-1" list="album-list" />
              <datalist id="album-list">
                {albums.map((album) => <option key={album} value={album} />)}
              </datalist>
            </div>
            <div>
              <Label>Image</Label>
              <div className="mt-1 flex items-center gap-3">
                {form.imageUrl ? (
                  <span className="relative h-16 w-24 overflow-hidden rounded-lg border border-border">
                    <Image src={form.imageUrl} alt="" fill sizes="96px" className="object-cover" unoptimized={form.imageUrl.startsWith("/api/")} />
                  </span>
                ) : (
                  <span className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">No image</span>
                )}
                <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Choose from library</Button>
              </div>
            </div>
            <div>
              <Label htmlFor="gallery-caption">Caption</Label>
              <Input id="gallery-caption" value={form.caption} onChange={(event) => setForm((c) => ({ ...c, caption: event.target.value, altText: event.target.value }))} className="mt-1" />
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(event) => setForm((c) => ({ ...c, featured: event.target.checked }))} /> Featured (homepage highlights)</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.visible} onChange={(event) => setForm((c) => ({ ...c, visible: event.target.checked }))} /> Visible on the public gallery</label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving} className="bg-royal text-white hover:bg-royal-light">
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : "Add to gallery"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(url) => setForm((c) => ({ ...c, imageUrl: url }))} />
    </div>
  );
}
