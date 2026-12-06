"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface LibraryImage {
  url: string;
  filename: string;
  source: "site" | "upload";
  byteSize: number | null;
  createdAt: string | null;
}

interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (url: string) => void;
  allowUpload?: boolean;
}

/** Reusable media-library chooser: pick an existing image or upload a new one. */
export function MediaPicker({ open, onOpenChange, onSelect, allowUpload = true }: MediaPickerProps) {
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Failed to load the media library.");
      setImages(data.images ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to load the media library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void loadLibrary(), 0);
    return () => window.clearTimeout(timer);
  }, [open, loadLibrary]);

  const upload = useCallback(
    async (file: File) => {
      setUploading(true);
      setError("");
      try {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/admin/media", { method: "POST", body: form });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || "The upload failed.");
        await loadLibrary();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "The upload failed.");
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [loadLibrary],
  );

  const filtered = images.filter((image) =>
    image.filename.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Media library</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {allowUpload && (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by file name…"
                className="max-w-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Upload image
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/avif,image/svg+xml"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                }}
              />
              <p className="text-xs text-muted-foreground">PNG, JPEG, WebP, AVIF or SVG up to 3 MB.</p>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 p-2.5 text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="max-h-[50vh] overflow-y-auto rounded-lg border border-border p-2">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading library…
              </div>
            ) : filtered.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No images found{query ? ` for “${query}”` : ""}.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {filtered.map((image) => (
                  <button
                    key={image.url}
                    type="button"
                    onClick={() => {
                      onSelect(image.url);
                      onOpenChange(false);
                    }}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-border transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    title={image.filename}
                  >
                    <Image
                      src={image.url}
                      alt={image.filename}
                      fill
                      sizes="120px"
                      className="object-cover"
                      unoptimized={image.url.startsWith("/api/")}
                    />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-0.5 text-[10px] text-white">
                      {image.filename}
                    </span>
                    <span className="absolute right-1 top-1 hidden rounded-full bg-emerald-600 p-0.5 text-white group-hover:block">
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
