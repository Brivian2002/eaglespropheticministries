import "server-only";

import { isStagingVerificationBuild } from "@/lib/staging";
import { listProductOverrides } from "@/lib/admin-db";

/**
 * Server-only catalog for local Paystack sales. File IDs must never be exposed
 * to the browser or returned from the products API.
 */

/** Google Drive file id of the signed Android APK provided by the ministry. */
const ANDROID_APK_DRIVE_FILE_ID = "1rEsH_LoRlR2PhlXUATAkrg8g6gModv9I";

/** The PDF edition included in the Android app bundle purchase. */
export const PDF_PRODUCT_ID = "the-endtimes-prophetic-guide-pdf";

export interface ProductConfig {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  currency: "GHS";
  coverImage: string;
  category: "pdf" | "android-app-bundle";
  isActive: boolean;
  googleDriveFileId?: string;
  fileName: string;
  contents: string[];
  fulfillmentNote?: string;
}

const PRODUCTS: ProductConfig[] = [
  {
    id: "the-endtimes-prophetic-guide-pdf",
    title: "THE ENDTIMES PROPHETIC GUIDE — PDF only",
    slug: "the-endtimes-prophetic-guide-pdf",
    description:
      "A digital PDF edition of Prophet Gabriel Christ Alorgo’s teaching on understanding biblical end-times prophecies.",
    price: 16000,
    currency: "GHS",
    coverImage: "/images/EPMBook.jpg",
    category: "pdf",
    isActive: true,
    googleDriveFileId: process.env.GOOGLE_DRIVE_FILE_ID,
    fileName: "THE_ENDTIMES_PROPHETIC_GUIDE.pdf",
    contents: ["Full book in PDF format"],
  },
  {
    id: "the-endtimes-prophetic-guide-android-app",
    title: "Android app bundle — book PDF + audiobook",
    slug: "the-endtimes-prophetic-guide-android-app",
    description:
      "The Android app bundle contains both the complete book PDF and its audiobook inside the app for reading and listening.",
    price: 20000,
    currency: "GHS",
    coverImage: "/images/EPMBook.jpg",
    category: "android-app-bundle",
    isActive: true,
    googleDriveFileId: process.env.EPM_ANDROID_APP_FILE_ID || ANDROID_APK_DRIVE_FILE_ID,
    fileName: "EaglesPropheticMinistries.apk",
    contents: ["Android app", "Complete book PDF inside the app", "Audiobook inside the app"],
    fulfillmentNote: "Signed release v1.0.1 (versionCode 2), approximately 1.06 GB.",
  },
];

/** The PDF asset delivered alongside an Android bundle purchase. */
export function getPdfProductForBundleDelivery(): ProductConfig | undefined {
  return PRODUCTS.find((product) => product.id === PDF_PRODUCT_ID);
}

export function getProductById(id: string): ProductConfig | undefined {
  return PRODUCTS.find((product) => product.id === id && product.isActive);
}

/** Fails closed unless every paid item has its private file and is approved for sale. */
export function isProductDeliveryReady(product: ProductConfig): boolean {
  if (!product.googleDriveFileId) return false;
  if (product.category === "android-app-bundle") {
    // The signed production APK is delivered from the ministry's Drive file.
    // Set EPM_ANDROID_APP_RELEASE_READY="false" to close the gate explicitly.
    if (
      process.env.EPM_ANDROID_APP_RELEASE_READY === "false" &&
      !isStagingVerificationBuild()
    ) {
      return false;
    }
  }
  return true;
}

export function getActiveProducts(): ProductConfig[] {
  return PRODUCTS.filter((product) => product.isActive);
}

/* ── Admin price/description/availability overrides ─────────────────── */

interface OverridesCache {
  rows: Awaited<ReturnType<typeof listProductOverrides>>;
  loadedAt: number;
}

const globals = globalThis as typeof globalThis & {
  __epmOverridesCache?: OverridesCache;
};

const OVERRIDES_TTL_MS = 30_000;

async function loadOverrides() {
  if (globals.__epmOverridesCache && Date.now() - globals.__epmOverridesCache.loadedAt < OVERRIDES_TTL_MS) {
    return globals.__epmOverridesCache.rows;
  }
  try {
    const rows = await listProductOverrides();
    globals.__epmOverridesCache = { rows, loadedAt: Date.now() };
    return rows;
  } catch {
    // Fail open to the code-defined catalog when the database is unreachable.
    return [] as Awaited<ReturnType<typeof listProductOverrides>>;
  }
}

/** Catalog merged with admin overrides (price, description, availability, cover image). */
export async function getCatalogProducts(): Promise<ProductConfig[]> {
  const overrides = await loadOverrides();
  return PRODUCTS.map((product) => {
    const override = overrides.find((row) => row.product_id === product.id);
    if (!override) return product;
    return {
      ...product,
      price: Number.isInteger(override.price) && (override.price as number) >= 100 ? (override.price as number) : product.price,
      description: override.description ?? product.description,
      isActive: override.is_active ?? product.isActive,
      coverImage: override.cover_image ?? product.coverImage,
    };
  });
}

export async function getActiveCatalogProducts(): Promise<ProductConfig[]> {
  return (await getCatalogProducts()).filter((product) => product.isActive);
}

export async function getCatalogProductById(id: string): Promise<ProductConfig | undefined> {
  return (await getCatalogProducts()).find((product) => product.id === id && product.isActive);
}

export function clearProductOverridesCache(): void {
  globals.__epmOverridesCache = undefined;
}
