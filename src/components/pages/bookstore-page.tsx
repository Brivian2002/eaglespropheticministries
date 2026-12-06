"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SELAR_LISTING = "https://selar.com/9n6015tb68";

type FulfillmentState = "idle" | "verifying" | "ready" | "error" | "fulfilled";
type AssetState = "available" | "downloading" | "complete" | "expired";

interface DownloadAsset {
  key: string;
  label: string;
  productTitle: string;
  ticket: string;
  expiresAt: string;
  state: AssetState;
  note?: string;
}

interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  currency: "GHS";
  coverImage: string;
  category: string;
  contents: string[];
  fulfillmentNote?: string;
  releaseReady?: boolean;
  purchasable: boolean;
}

const FALLBACK_PRODUCTS: Product[] = [
  {
    id: "the-endtimes-prophetic-guide-pdf",
    title: "The Endtimes Prophetic Guide — PDF only",
    slug: "the-endtimes-prophetic-guide-pdf",
    description: "The complete book in a digital PDF edition.",
    price: 16000,
    currency: "GHS",
    coverImage: "/images/EPMBook.jpg",
    category: "pdf",
    contents: ["Full book in PDF format"],
    purchasable: false,
  },
  {
    id: "the-endtimes-prophetic-guide-android-app",
    title: "Android app bundle — book PDF + audiobook",
    slug: "the-endtimes-prophetic-guide-android-app",
    description: "The Android app bundle contains both the complete book PDF and its audiobook inside the app.",
    price: 20000,
    currency: "GHS",
    coverImage: "/images/EPMBook.jpg",
    category: "android-app-bundle",
    contents: ["Android app", "Complete book PDF inside the app", "Audiobook inside the app"],
    fulfillmentNote: "Signed release v1.0.1 (versionCode 2), approximately 1.06 GB.",
    releaseReady: true,
    purchasable: false,
  },
];

export function BookStorePage() {
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [productsError, setProductsError] = useState("");
  const [purchaseEmail, setPurchaseEmail] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [initiating, setInitiating] = useState(false);
  const [initError, setInitError] = useState("");
  const [fulfillment, setFulfillment] = useState<FulfillmentState>("idle");
  const [fulfillmentMessage, setFulfillmentMessage] = useState("");
  const [assets, setAssets] = useState<DownloadAsset[]>([]);
  const [paymentReference, setPaymentReference] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const verificationInProgress = useRef("");

  const fetchProducts = useCallback(async () => {
    setProductsError("");
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.products) || data.products.length !== 2) {
        throw new Error("The product list could not be loaded.");
      }
      setProducts(data.products);
    } catch {
      setProducts(FALLBACK_PRODUCTS);
      setProductsError("The live catalogue could not be reached. Checkout is disabled until it is available.");
    }
  }, []);

  const verifyPayment = useCallback(async (reference: string) => {
    if (!reference || verificationInProgress.current === reference) return;
    verificationInProgress.current = reference;
    setPaymentReference(reference);
    setFulfillment("verifying");
    setFulfillmentMessage("");

    try {
      const response = await fetch(`/api/download/verify?reference=${encodeURIComponent(reference)}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.success || typeof data.ticket !== "string") {
        throw new Error(data.error || "We could not confirm this payment. No download authorization was issued.");
      }

      const issuedAssets: DownloadAsset[] = Array.isArray(data.assets)
        ? data.assets.map(
            (asset: {
              key: string;
              label?: string;
              productTitle?: string;
              ticket?: string;
              expiresAt?: string;
              unavailable?: boolean;
            }) => ({
              key: asset.key,
              label:
                asset.key === "apk"
                  ? "Download Android app (APK)"
                  : "Download PDF book",
              productTitle: asset.productTitle || productTitle,
              ticket: typeof asset.ticket === "string" ? asset.ticket : "",
              expiresAt: typeof asset.expiresAt === "string" ? asset.expiresAt : data.expiresAt,
              state: (typeof asset.ticket === "string" ? "available" : "expired") as AssetState,
              note: asset.unavailable
                ? "Already delivered or no longer available for this reference."
                : undefined,
            }),
          )
        : [
            {
              key: "pdf",
              label: "Download PDF",
              productTitle: data.productTitle || "your item",
              ticket: data.ticket,
              expiresAt: data.expiresAt || "",
              state: "available" as AssetState,
            },
          ];

      setAssets(issuedAssets);
      setProductTitle(data.productTitle || "your item");
      setPaymentReference("");
      setFulfillment("ready");

      // Reflect the successful purchase in the storefront cards immediately.
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete("trxref");
      currentUrl.searchParams.delete("reference");
      window.history.replaceState({}, "", `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
      void fetchProducts();
    } catch (error) {
      setFulfillmentMessage(error instanceof Error ? error.message : "Payment verification failed.");
      setFulfillment("error");
    } finally {
      verificationInProgress.current = "";
    }
  }, [fetchProducts, productTitle]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchProducts(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchProducts]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("trxref") || params.get("reference") || "";
    if (!reference) return;
    const timer = window.setTimeout(() => void verifyPayment(reference), 0);
    return () => window.clearTimeout(timer);
  }, [verifyPayment]);

  // Poll per-asset status while a download is running so the interface can
  // confirm completion without guessing whether the file reached the device.
  useEffect(() => {
    const downloading = assets.filter((asset) => asset.state === "downloading" && asset.ticket);
    if (downloading.length === 0) return;
    let active = true;
    let requestRunning = false;

    const pollStatus = async () => {
      if (requestRunning || !active) return;
      requestRunning = true;
      try {
        for (const asset of downloading) {
          const response = await fetch("/api/download/status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticket: asset.ticket }),
            cache: "no-store",
          });
          const data = await response.json();
          if (!active) return;
          setAssets((current) =>
            current.map((item) => {
              if (item.ticket !== asset.ticket) return item;
              if (data.state === "consumed") return { ...item, state: "complete", note: "Delivered. The file finished streaming from the secure store." };
              if (data.state === "issued") return { ...item, state: "available", note: "The download did not finish. Your authorization is still available — try again." };
              if (data.state === "expired" || response.status === 404 || response.status === 410) {
                return { ...item, state: "expired", note: "This authorization expired. Start again from the store." };
              }
              return item;
            }),
          );
        }
      } catch {
        // Keep polling during transient network failures; tickets stay valid server-side.
      } finally {
        requestRunning = false;
      }
    };

    void pollStatus();
    const interval = window.setInterval(() => void pollStatus(), 2500);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [assets]);

  const formatPrice = (amount: number) => `GHS ${(amount / 100).toFixed(2)}`;

  const handlePurchase = async (product: Product) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(purchaseEmail.trim())) {
      setInitError("Enter a valid email address to continue to Paystack.");
      return;
    }
    if (!product.purchasable) {
      setInitError("Secure checkout is not configured for this deployment. No payment has been started.");
      return;
    }

    setInitError("");
    setInitiating(true);
    try {
      const response = await fetch("/api/paystack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: purchaseEmail.trim(), productId: product.id, type: "book" }),
      });
      const data = await response.json();
      if (!response.ok || data.error || typeof data.authorization_url !== "string") {
        throw new Error(data.error || "Payment initialization failed.");
      }
      const authorizationUrl = new URL(data.authorization_url);
      if (authorizationUrl.protocol !== "https:" || authorizationUrl.hostname !== "checkout.paystack.com") {
        throw new Error("The payment provider returned an unexpected checkout link.");
      }
      window.location.assign(authorizationUrl.toString());
    } catch (error) {
      setInitError(error instanceof Error ? error.message : "Network error. Please try again.");
    } finally {
      setInitiating(false);
    }
  };

  const startDownload = (asset: DownloadAsset) => {
    if (!asset.ticket) return;
    let frame = document.getElementById("epm-download-frame") as HTMLIFrameElement | null;
    if (!frame) {
      frame = document.createElement("iframe");
      frame.id = "epm-download-frame";
      frame.name = "epm-download-frame";
      frame.title = "Secure file download";
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden", "true");
      frame.style.display = "none";
      document.body.appendChild(frame);
    }
    const form = document.createElement("form");
    form.method = "POST";
    form.action = "/api/download/stream";
    form.target = frame.name;
    form.style.display = "none";
    const field = document.createElement("input");
    field.type = "hidden";
    field.name = "ticket";
    field.value = asset.ticket;
    form.appendChild(field);
    document.body.appendChild(form);
    form.submit();
    form.remove();

    setAssets((current) =>
      current.map((item) =>
        item.ticket === asset.ticket
          ? { ...item, state: "downloading", note: "The secure download is starting. Large files can take a while; keep this page open." }
          : item,
      ),
    );
  };

  const allDelivered = assets.length > 0 && assets.every((asset) => asset.state === "complete");
  const anyExpired = assets.length > 0 && assets.every((asset) => asset.state === "expired");

  const resetToStore = () => {
    setFulfillment("idle");
    setFulfillmentMessage("");
    setAssets([]);
    setProductTitle("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const flowTitle: Record<FulfillmentState, string> = {
    idle: "",
    verifying: "Checking payment",
    ready: "Your payment is verified",
    error: "Payment verification needs attention",
    fulfilled: "Purchase complete",
  };

  return (
    <main className="flex flex-col">
      <header className="relative overflow-hidden bg-royal px-4 py-10 md:px-8 md:py-14">
        <div className="absolute inset-0 opacity-20" aria-hidden="true">
          <Image src="/images/Ministeybanner.jpg" alt="" fill className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-royal-dark/80 via-royal/60 to-royal-dark/80" aria-hidden="true" />
        <div className="container mx-auto max-w-6xl relative z-10">
          <nav aria-label="Breadcrumb" className="mb-3 text-xs text-white/60">
            <ol className="flex items-center gap-1.5">
              <li><Link href="/" className="hover:text-gold">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-gold">Book Store</li>
            </ol>
          </nav>
          <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-gold">Ministry Resources</p>
          <h1 className="mt-1 font-[var(--font-playfair)] text-2xl font-bold text-white md:text-3xl">Book Store</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/75">
            Get THE ENDTIMES PROPHETIC GUIDE by Prophet Gabriel Christ Alorgo. Local checkout is securely
            verified with Paystack before a private download is released.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-white/70">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-black/20 px-3 py-1"><ShieldCheck className="h-3.5 w-3.5 text-gold" /> Verified payments</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-black/20 px-3 py-1"><Lock className="h-3.5 w-3.5 text-gold" /> Private file delivery</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-black/20 px-3 py-1"><BadgeCheck className="h-3.5 w-3.5 text-gold" /> Official ministry edition</span>
          </div>
        </div>
      </header>

      {fulfillment !== "idle" && (
        <section className="container mx-auto w-full max-w-6xl px-4 pt-6 md:px-8" aria-live="polite">
          <Card className="border-gold/30 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                {fulfillment === "verifying" ? (
                  <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-royal" />
                ) : fulfillment === "ready" ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : fulfillment === "error" ? (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                )}
                <div className="flex-1">
                  <h2 className="font-semibold text-foreground">
                    {flowTitle[fulfillment]}
                    {productTitle ? ` — ${productTitle}` : ""}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {fulfillmentMessage ||
                      (fulfillment === "ready"
                        ? "Paystack confirmed the exact amount, currency, payment reference, and product. Start your downloads below."
                        : fulfillment === "verifying"
                          ? "We are checking the transaction directly with Paystack; no download is available before confirmation."
                          : "")}
                  </p>
                </div>
                <div className="shrink-0">
                  {fulfillment === "error" && paymentReference && (
                    <Button onClick={() => void verifyPayment(paymentReference)} variant="outline" size="sm">
                      <RefreshCw className="mr-2 h-4 w-4" /> Verify again
                    </Button>
                  )}
                </div>
              </div>

              {fulfillment === "ready" && (
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {assets.map((asset) => (
                    <div
                      key={asset.key}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-4"
                    >
                      <div className="flex items-center gap-2">
                        {asset.key === "apk" ? (
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-royal/10"><Smartphone className="h-5 w-5 text-royal" /></span>
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold/10"><FileText className="h-5 w-5 text-gold-dark" /></span>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-foreground">{asset.productTitle}</p>
                          <p className="text-xs text-muted-foreground">
                            {asset.key === "apk"
                              ? "Android application file (about 1.06 GB)"
                              : "The complete book as a PDF file"}
                          </p>
                        </div>
                      </div>
                      {asset.note && (
                        <p className={`text-xs leading-relaxed ${asset.state === "complete" ? "text-emerald-700 dark:text-emerald-400" : asset.state === "expired" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>
                          {asset.note}
                        </p>
                      )}
                      {asset.state === "downloading" && (
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Streaming securely — you can start the other download while this finishes.
                        </p>
                      )}
                      <div className="mt-1">
                        {asset.state === "complete" ? (
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" /> Delivered
                          </span>
                        ) : asset.state === "expired" ? (
                          <span className="inline-flex items-center gap-1.5 text-sm text-amber-700 dark:text-amber-400">
                            <AlertCircle className="h-4 w-4" /> Authorization expired
                          </span>
                        ) : (
                          <Button
                            onClick={() => startDownload(asset)}
                            className="w-full bg-royal text-white hover:bg-royal-light"
                            disabled={asset.state === "downloading"}
                          >
                            <Download className="mr-2 h-4 w-4" />
                            {asset.key === "apk" ? "Download Android app (APK)" : "Download PDF book"}
                          </Button>
                        )}
                      </div>
                      {asset.expiresAt && asset.state !== "complete" && (
                        <p className="text-[11px] text-muted-foreground">
                          One-time authorization expires at {new Date(asset.expiresAt).toLocaleTimeString()}.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {fulfillment === "ready" && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">
                    {allDelivered
                      ? "Both files were delivered. You can return to the store or explore more of the ministry."
                      : anyExpired
                        ? "Your download window closed. You can pay again any time — the ministry is notified of nothing until a purchase succeeds."
                        : "Finished? Use the button to return to the Book Store."}
                  </p>
                  <Button onClick={resetToStore} variant="outline" size="sm">
                    <ArrowRight className="mr-2 h-4 w-4" /> Return to Book Store
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      <section className="py-10 md:py-14">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="mb-8 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/10">
              <BookOpen className="h-5 w-5 text-gold" />
            </div>
            <div>
              <h2 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">
                The Endtimes Prophetic Guide
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Three ways to get the book, together in one place. Prices are in Ghana cedis.
              </p>
            </div>
          </div>

          {productsError && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{productsError}</span>
              <Button onClick={() => void fetchProducts()} variant="ghost" size="sm" className="ml-auto">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-3">
            {products.map((product) => {
              const isApp = product.category === "android-app-bundle";
              const bundlePdf = products.find((item) => item.category === "pdf");
              return (
                <Card
                  key={product.id}
                  className={`flex h-full flex-col overflow-hidden rounded-2xl border-border shadow-sm transition-all duration-300 hover:shadow-lg ${isApp ? "ring-1 ring-gold/40" : ""}`}
                >
                  <div className="relative flex h-48 items-center justify-center overflow-hidden bg-gradient-to-br from-royal-dark via-royal to-royal-dark p-4">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.18),transparent_60%)]" aria-hidden="true" />
                    <div className="relative w-24">
                      <Image
                        src={product.coverImage || "/images/EPMBook.jpg"}
                        alt="Cover of THE ENDTIMES PROPHETIC GUIDE by Prophet Gabriel Christ Alorgo"
                        width={192}
                        height={256}
                        className="rounded-md object-contain shadow-xl ring-1 ring-gold/40"
                      />
                    </div>
                    {isApp && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-royal-dark">
                        <Sparkles className="h-3 w-3" /> Best value
                      </span>
                    )}
                  </div>
                  <CardContent className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary" className="rounded-full bg-gold/10 text-[10px] uppercase tracking-wider text-gold-dark dark:text-gold">
                        {isApp ? "Android app + PDF bundle" : "Digital PDF"}
                      </Badge>
                      <span className="text-lg font-bold text-royal dark:text-gold">{formatPrice(product.price)}</span>
                    </div>
                    <h3 className="mt-3 font-[var(--font-playfair)] text-base font-bold leading-snug text-foreground">
                      {isApp ? "Android App Bundle" : "Digital PDF Edition"}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>
                    <ul className="mt-3 space-y-1.5 text-xs text-foreground/85">
                      {product.contents.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          {item.toLowerCase().includes("audio") ? (
                            <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                          ) : isApp ? (
                            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                          ) : (
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                          )}
                          <span>{item}</span>
                        </li>
                      ))}
                      {isApp && bundlePdf && (
                        <li className="flex items-start gap-2 text-muted-foreground">
                          <Download className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                          <span>After payment you can download the APK and the PDF separately</span>
                        </li>
                      )}
                    </ul>
                    {product.fulfillmentNote && (
                      <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-100">
                        <strong>Release status:</strong> {product.fulfillmentNote}
                      </p>
                    )}
                    <Button
                      className="mt-auto w-full bg-gold py-5 font-semibold text-royal-dark hover:bg-gold-dark"
                      onClick={() => { setSelectedProduct(product); setInitError(""); }}
                      disabled={!product.purchasable}
                      title={!product.purchasable ? "Checkout is not configured or the release is pending" : undefined}
                    >
                      <CreditCard className="mr-2 h-4 w-4" />
                      {product.purchasable ? "Continue to checkout" : "Checkout unavailable"}
                    </Button>
                    {!product.purchasable && (
                      <p className="mt-2 text-center text-[11px] text-muted-foreground">
                        No payment will be started here.
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            <a
              href={SELAR_LISTING}
              target="_blank"
              rel="noopener noreferrer"
              className="group h-full rounded-2xl focus:outline-none focus:ring-2 focus:ring-royal"
            >
              <Card className="flex h-full flex-col overflow-hidden rounded-2xl border-border shadow-sm transition-all duration-300 group-hover:shadow-lg">
                <div className="relative flex h-48 items-center justify-center overflow-hidden bg-gradient-to-br from-royal-dark via-royal to-royal-dark p-4">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.18),transparent_60%)]" aria-hidden="true" />
                  <div className="relative w-24">
                    <Image
                      src="/images/EPMBook.jpg"
                      alt="Cover of THE ENDTIMES PROPHETIC GUIDE"
                      width={192}
                      height={256}
                      className="rounded-md object-contain shadow-xl ring-1 ring-gold/40"
                    />
                  </div>
                  <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md border border-black/5 bg-white/95 px-2 py-1 shadow-sm">
                    <Image src="/images/selar-logo.png" alt="" width={18} height={18} className="rounded" />
                    <span className="text-xs font-bold text-[#262626]">Selar</span>
                  </span>
                </div>
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="w-fit rounded-full border-emerald-600/25 bg-emerald-600/5 text-[10px] uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      Ministry listing
                    </Badge>
                    <span className="text-sm font-semibold text-muted-foreground">International</span>
                  </div>
                  <h3 className="mt-3 font-[var(--font-playfair)] text-base font-bold text-foreground">Buy on Selar</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Prefer Selar? Open the ministry&rsquo;s existing listing on Selar&rsquo;s secure storefront for
                    card and mobile-money checkout.
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-5 text-xs font-semibold text-royal dark:text-gold">
                    <span>Open Selar listing</span>
                    <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </CardContent>
              </Card>
            </a>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Lock, title: "Server-set pricing", text: "The checkout amount is set on the server, so prices cannot be manipulated from the browser." },
              { icon: ShieldCheck, title: "Verified before delivery", text: "Paystack confirms status, exact amount, currency, reference, and product before any download is issued." },
              { icon: Download, title: "Private, one-time delivery", text: "A short-lived authorization streams each file without ever publishing a public Drive link." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-3 rounded-xl border border-border bg-card p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>

          <Card className="mt-8 rounded-2xl border-border">
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold text-foreground">Need help with a purchase?</h2>
              <div className="mt-3 flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:gap-6">
                <a href="mailto:eaglespropheticministries@gmail.com" className="flex items-center gap-2 hover:text-royal dark:hover:text-gold">
                  <Mail className="h-4 w-4" /> eaglespropheticministries@gmail.com
                </a>
                <a href="https://wa.me/233257870755" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-green-600">
                  <MessageCircle className="h-4 w-4" /> WhatsApp: +233 257 870 755
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {selectedProduct && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null); }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="purchase-title" className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-gold">Secure checkout</p>
                <h2 id="purchase-title" className="mt-1 font-[var(--font-playfair)] text-lg font-bold text-foreground">
                  {selectedProduct.category === "android-app-bundle" ? "Android App Bundle" : "Digital PDF Edition"}
                </h2>
              </div>
              <button type="button" onClick={() => setSelectedProduct(null)} aria-label="Close checkout dialog" className="rounded p-1 text-muted-foreground hover:text-foreground">×</button>
            </div>
            <div className="mb-5 flex items-center justify-between rounded-lg bg-muted p-3">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-lg font-bold text-royal dark:text-gold">{formatPrice(selectedProduct.price)}</span>
            </div>
            {initError && <p role="alert" className="mb-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-600">{initError}</p>}
            <div className="space-y-4">
              <div>
                <Label htmlFor="purchase-email">Email address</Label>
                <Input
                  id="purchase-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={purchaseEmail}
                  onChange={(event) => setPurchaseEmail(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter") void handlePurchase(selectedProduct); }}
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">Paystack uses this email for your transaction receipt.</p>
              </div>
              <Button
                onClick={() => void handlePurchase(selectedProduct)}
                disabled={initiating || !selectedProduct.purchasable}
                className="w-full bg-gold py-5 font-semibold text-royal-dark hover:bg-gold-dark"
              >
                {initiating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Opening Paystack…</> : <><CreditCard className="mr-2 h-4 w-4" /> Continue to Paystack</>}
              </Button>
            </div>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">
              <Lock className="mr-1 inline h-3 w-3" /> Payment details are entered on Paystack&rsquo;s secure checkout. You will return here automatically.
            </p>
          </section>
        </div>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://eaglespropheticministries.vercel.app/" },
                  { "@type": "ListItem", position: 2, name: "Book Store", item: "https://eaglespropheticministries.vercel.app/bookstore" },
                ],
              },
              {
                "@type": "Book",
                name: "THE ENDTIMES PROPHETIC GUIDE",
                author: { "@type": "Person", name: "Prophet Gabriel Christ Alorgo" },
                bookFormat: "https://schema.org/EBook",
                inLanguage: "en",
                url: "https://eaglespropheticministries.vercel.app/bookstore",
                image: "https://eaglespropheticministries.vercel.app/images/EPMBook.jpg",
                publisher: { "@type": "Organization", name: "Eagles Prophetic Ministries" },
                offers: [
                  { "@type": "Offer", name: "Digital PDF edition", price: "160.00", priceCurrency: "GHS", availability: "https://schema.org/InStock", url: "https://eaglespropheticministries.vercel.app/bookstore" },
                  { "@type": "Offer", name: "Android app bundle (PDF + audiobook)", price: "200.00", priceCurrency: "GHS", availability: "https://schema.org/InStock", url: "https://eaglespropheticministries.vercel.app/bookstore" },
                ],
              },
            ],
          }),
        }}
      />
    </main>
  );
}
