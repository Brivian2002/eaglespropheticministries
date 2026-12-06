import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { deleteAdminMedia, listAdminMedia, saveAdminMedia } from "@/lib/admin-db";
import { promises as fs } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = /^image\/(png|jpeg|gif|webp|avif|svg\+xml)$/i;

interface LibraryImage {
  url: string;
  filename: string;
  source: "site" | "upload";
  byteSize: number | null;
  createdAt: string | null;
}

async function listSiteImages(): Promise<LibraryImage[]> {
  try {
    const dir = path.join(process.cwd(), "public", "images");
    const entries = await fs.readdir(dir);
    return entries
      .filter((name) => /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(name))
      .sort()
      .map((name) => ({
        url: `/images/${name}`,
        filename: name,
        source: "site" as const,
        byteSize: null,
        createdAt: null,
      }));
  } catch {
    return [];
  }
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const [uploads, siteImages] = await Promise.all([listAdminMedia(), listSiteImages()]);
    const uploadedImages: LibraryImage[] = uploads.map((row) => ({
      url: `/api/media/${row.id}`,
      filename: row.filename,
      source: "upload" as const,
      byteSize: row.byte_size,
      createdAt: row.created_at.toISOString(),
    }));
    return NextResponse.json(
      { images: [...uploadedImages, ...siteImages] },
      { headers: noStoreHeaders() },
    );
  } catch {
    return NextResponse.json(
      { error: "The media library is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400, headers: noStoreHeaders() });
    }
    if (!ALLOWED_MIME.test(file.type)) {
      return NextResponse.json({ error: "Only PNG, JPEG, GIF, WebP, AVIF or SVG images are supported." }, { status: 415, headers: noStoreHeaders() });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Images must be 3 MB or smaller." }, { status: 413, headers: noStoreHeaders() });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveAdminMedia({
      filename: file.name || "upload",
      mimeType: file.type,
      data: buffer,
    });
    return NextResponse.json(
      {
        image: {
          url: `/api/media/${saved.id}`,
          filename: saved.filename,
          source: "upload",
          byteSize: saved.byte_size,
          createdAt: saved.created_at.toISOString(),
        },
      },
      { status: 201, headers: noStoreHeaders() },
    );
  } catch {
    return NextResponse.json(
      { error: "The image could not be uploaded. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "A valid uploaded image id is required." }, { status: 400, headers: noStoreHeaders() });
  }
  try {
    const deleted = await deleteAdminMedia(id);
    if (!deleted) {
      return NextResponse.json({ error: "Image not found." }, { status: 404, headers: noStoreHeaders() });
    }
    return NextResponse.json({ success: true }, { headers: noStoreHeaders() });
  } catch {
    return NextResponse.json(
      { error: "The image could not be deleted. Please try again." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
