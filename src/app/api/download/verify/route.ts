import { NextRequest, NextResponse } from "next/server";
import {
  getActiveCatalogProducts,
  getPdfProductForBundleDelivery,
  isProductDeliveryReady,
} from "@/lib/product-config";
import { issueDownloadTicket } from "@/lib/download-ticket-store";
import { verifyPaystackProductPurchase } from "@/lib/paystack-verification";
import { isPreviewDeployment, isStagingVerificationBuild } from "@/lib/staging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IssuedAsset {
  key: string;
  label: string;
  productTitle: string;
  ticket: string;
  expiresAt: string;
}

interface UnavailableAsset {
  key: string;
  label: string;
  productTitle: string;
  unavailable: true;
}

type VerifyAsset = IssuedAsset | UnavailableAsset;

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store, private, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

/** Android bundles deliver two files: the APK and the PDF book edition. */
function buildBundleAssets(reference: string) {
  const assets: { key: string; label: string; referenceKey: string; ttlSeconds: number }[] = [];
  assets.push({
    key: "apk",
    label: "Download Android app (APK)",
    referenceKey: reference,
    ttlSeconds: 2 * 60 * 60,
  });
  const pdfProduct = getPdfProductForBundleDelivery();
  if (pdfProduct?.googleDriveFileId) {
    assets.push({
      key: "pdf",
      label: "Download PDF book",
      referenceKey: `${reference}#pdf`,
      ttlSeconds: 2 * 60 * 60,
    });
  }
  return assets;
}

export async function GET(request: NextRequest) {
  if (isStagingVerificationBuild() || isPreviewDeployment()) {
    return NextResponse.json(
      { error: "Live payment verification is disabled on staging and preview deployments." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
  const reference = request.nextUrl.searchParams.get("reference")?.trim();
  if (!reference || reference.length > 128 || !/^[A-Za-z0-9_-]+$/.test(reference)) {
    return NextResponse.json(
      { error: "A valid payment reference is required." },
      { status: 400, headers: noStoreHeaders() },
    );
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Secure payment verification is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders() },
    );
  }

  try {
    const catalog = await getActiveCatalogProducts();
    const product = await verifyPaystackProductPurchase(
      reference,
      secretKey,
      catalog.filter(isProductDeliveryReady),
    );

    if (!product) {
      return NextResponse.json(
        { error: "Payment could not be confirmed for this bookstore item. No download was issued." },
        { status: 402, headers: noStoreHeaders() },
      );
    }

    if (!isProductDeliveryReady(product)) {
      return NextResponse.json(
        { error: "The purchased file is not configured for secure delivery. Please contact the ministry." },
        { status: 503, headers: noStoreHeaders() },
      );
    }

    const ttlSeconds = product.category === "android-app-bundle" ? 2 * 60 * 60 : 15 * 60;

    // Plan the files this purchase authorizes. Android bundles authorize both
    // the APK and the PDF edition; each gets its own independent one-time ticket.
    const plan =
      product.category === "android-app-bundle"
        ? buildBundleAssets(reference).map((asset) => ({ ...asset, productId: asset.key === "pdf" ? (getPdfProductForBundleDelivery()?.id ?? "") : product.id }))
        : [{ key: "pdf", label: "Download PDF", referenceKey: reference, ttlSeconds, productId: product.id }];

    const assets: VerifyAsset[] = [];
    let primaryTicket = "";
    let primaryExpiresAt = "";

    for (const asset of plan) {
      if (!asset.productId) continue;
      try {
        const issued = await issueDownloadTicket(asset.referenceKey, asset.productId, asset.ttlSeconds);
        if (issued) {
          assets.push({
            key: asset.key,
            label: asset.label,
            productTitle: asset.key === "pdf" && product.category === "pdf" ? product.title : (asset.key === "pdf" ? (getPdfProductForBundleDelivery()?.title ?? product.title) : product.title),
            ticket: issued.token,
            expiresAt: issued.expiresAt,
          });
          if (!primaryTicket) {
            primaryTicket = issued.token;
            primaryExpiresAt = issued.expiresAt;
          }
        } else {
          assets.push({
            key: asset.key,
            label: asset.label,
            productTitle: product.title,
            unavailable: true,
          });
        }
      } catch {
        assets.push({
          key: asset.key,
          label: asset.label,
          productTitle: product.title,
          unavailable: true,
        });
      }
    }

    if (!primaryTicket) {
      return NextResponse.json(
        { error: "This payment's download authorization is already in use or has been fulfilled." },
        { status: 409, headers: noStoreHeaders() },
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        ticket: primaryTicket,
        productTitle: product.title,
        expiresAt: primaryExpiresAt,
        assets,
      },
      { headers: noStoreHeaders() },
    );
    response.cookies.set("epm_download_auth", primaryTicket, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/api/download",
      expires: new Date(primaryExpiresAt),
    });
    return response;
  } catch (error) {
    console.error("Secure download verification failed:", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json(
      { error: "Secure download preparation is temporarily unavailable. Please contact the ministry." },
      { status: 503, headers: noStoreHeaders() },
    );
  }
}
