"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { adminFetch, ErrorNote, formatDate } from "@/components/admin/ui-bits";

interface LibraryImage {
  url: string;
  filename: string;
  source: "site" | "upload";
  byteSize: number | null;
  createdAt: string | null;
}

/**
 * Central media library: preview, search, upload, copy URLs, and delete
 * uploaded images. Site images (from /public/images) are listed for reuse.
 */
export function MediaManager() {
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ images: LibraryImage[] }>("/api/admin/media");
    if (result.ok) setImages(result.data.images);
    else setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const upload = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "The upload failed.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const remove = async (image: LibraryImage) => {
    if (image.source !== "upload") {
      window.alert("Built-in site images cannot be deleted here — they ship with the website.");
      return;
    }
    if (!window.confirm(`Delete uploaded image “${image.filename}”? Content using it will lose the image.`)) return;
    const id = image.url.split("/").pop() ?? "";
    const result = await adminFetch(`/api/admin/media?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  const copyUrl = async (image: LibraryImage) => {
    try {
      await navigator.clipboard.writeText(image.url.startsWith("http") ? image.url : `${window.location.origin}${image.url}`);
      setCopied(image.url);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt("Copy this image URL:", image.url);
    }
  };

  const filtered = images.filter((image) => image.filename.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Media Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Shared images for posts, events, flyers, and the gallery. Reuse existing files before uploading duplicates.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center">
          <input
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/avif,image/svg+xml"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <span className="inline-flex items-center gap-2 rounded-md bg-royal px-3 py-2 text-sm font-medium text-white hover:bg-royal-light">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload image
          </span>
        </label>
      </div>

      <ErrorNote message={error} />

      <Card className="rounded-xl border-border">
        <CardContent className="p-4">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by file name…" className="max-w-xs" />
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading library…</div>
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No images found.</p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {filtered.map((image) => (
                <div key={image.url} className="group overflow-hidden rounded-lg border border-border">
                  <div className="relative aspect-square bg-muted">
                    { }
                    <img src={image.url} alt={image.filename} className="h-full w-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-foreground" title={image.filename}>{image.filename}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {image.source === "upload" ? `Uploaded ${formatDate(image.createdAt)}` : "Site asset"}
                      {image.byteSize ? ` · ${(image.byteSize / 1024).toFixed(0)} KB` : ""}
                    </p>
                    <div className="mt-1.5 flex gap-1">
                      <Button variant="outline" size="sm" className="h-7 flex-1 text-[11px]" onClick={() => void copyUrl(image)}>
                        {copied === image.url ? "Copied" : "Copy URL"}
                      </Button>
                      <Button variant="outline" size="sm" className="h-7 w-7 p-0" asChild>
                        <a href={image.url} download target="_blank" rel="noopener noreferrer" aria-label={`Download ${image.filename}`}>
                          <Download className="h-3 w-3" />
                        </a>
                      </Button>
                      {image.source === "upload" && (
                        <Button variant="outline" size="sm" className="h-7 w-7 p-0 text-red-600" onClick={() => void remove(image)} aria-label={`Delete ${image.filename}`}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
