"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminFetch, ErrorNote, formatDateTime, formatGhs, StatusBadge } from "@/components/admin/ui-bits";

interface Override {
  product_id: string;
  description: string | null;
  price: number | null;
  is_active: boolean | null;
  cover_image: string | null;
  updated_at: string;
}

interface Purchase {
  reference: string;
  product_id: string;
  state: string;
  issued_at: string;
  consumed_at: string | null;
  expires_at: string;
}

const PRODUCTS = [
  {
    id: "the-endtimes-prophetic-guide-pdf",
    name: "THE ENDTIMES PROPHETIC GUIDE — Digital PDF",
    basePrice: 16000,
    baseDescription: "A digital PDF edition of Prophet Gabriel Christ Alorgo’s teaching on understanding biblical end-times prophecies.",
    defaultCoverImage: "/images/EPMBook.jpg",
  },
  {
    id: "the-endtimes-prophetic-guide-android-app",
    name: "THE ENDTIMES PROPHETIC GUIDE — Android App Bundle",
    basePrice: 20000,
    baseDescription: "The Android app bundle contains both the complete book PDF and its audiobook inside the app for reading and listening.",
    defaultCoverImage: "/images/EPMBook.jpg",
  },
];

export function BookstoreManager() {
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [savedProduct, setSavedProduct] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { price: string; description: string; isActive: boolean; coverImage: string }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ overrides: Override[]; purchases: Purchase[] }>("/api/admin/products");
    if (result.ok) {
      const map: Record<string, Override> = {};
      result.data.overrides.forEach((row) => {
        map[row.product_id] = row;
      });
      setOverrides(map);
      setDrafts(Object.fromEntries(
        PRODUCTS.map((product) => {
          const override = map[product.id];
          return [product.id, {
            price: String((override?.price ?? product.basePrice) / 100),
            description: override?.description ?? product.baseDescription,
            isActive: override?.is_active ?? true,
            coverImage: override?.cover_image ?? product.defaultCoverImage,
          }];
        }),
      ));
      setPurchases(result.data.purchases);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const save = async (productId: string) => {
    setFormError("");
    const draft = drafts[productId];
    if (!draft) return;
    const pesewas = Math.round(Number(draft.price) * 100);
    if (!Number.isFinite(pesewas) || pesewas < 100) {
      setFormError("Price must be at least GHS 1.00.");
      return;
    }
    setSaving(productId);
    const result = await adminFetch("/api/admin/products", {
      method: "PUT",
      body: JSON.stringify({
        productId,
        price: pesewas,
        description: draft.description,
        isActive: draft.isActive,
        coverImage: draft.coverImage,
      }),
    });
    if (result.ok) {
      setSavedProduct(productId);
      window.setTimeout(() => setSavedProduct(null), 2500);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Bookstore</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pricing, descriptions, and availability update the storefront instantly. Paystack checkout and secure delivery stay untouched.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
      </div>

      <ErrorNote message={error} />
      <ErrorNote message={formError} />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading bookstore…</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {PRODUCTS.map((product) => {
            const override = overrides[product.id];
            const draft = drafts[product.id];
            return (
              <Card key={product.id} className="rounded-xl border-border">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-foreground">{product.name}</h2>
                    <StatusBadge status={draft?.isActive ? "active" : "off"} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Default price {formatGhs(product.basePrice)}{override ? ` · overridden ${formatDateTime(override.updated_at)}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                    <span className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-background">
                      {draft?.coverImage && <Image src={draft.coverImage} alt={`${product.name} cover preview`} fill sizes="80px" className="object-contain" unoptimized={draft.coverImage.startsWith("/api/")} />}
                    </span>
                    <div className="space-y-2">
                      <div><p className="text-sm font-medium">Book cover image</p><p className="text-xs text-muted-foreground">Choose an existing image or upload one to the media library.</p></div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setPickerFor(product.id)}><ImagePlus className="mr-2 h-4 w-4" /> Choose image</Button>
                        {draft?.coverImage !== product.defaultCoverImage && <Button type="button" variant="ghost" size="sm" onClick={() => setDrafts((current) => ({ ...current, [product.id]: { ...current[product.id], coverImage: product.defaultCoverImage } }))}>Use default cover</Button>}
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                    <div>
                      <Label htmlFor={`price-${product.id}`}>Price (GHS)</Label>
                      <Input
                        id={`price-${product.id}`}
                        type="number"
                        min="1"
                        step="0.01"
                        value={draft?.price ?? ""}
                        onChange={(event) => setDrafts((current) => ({ ...current, [product.id]: { ...current[product.id], price: event.target.value } }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor={`desc-${product.id}`}>Description</Label>
                      <Textarea
                        id={`desc-${product.id}`}
                        value={draft?.description ?? ""}
                        rows={3}
                        onChange={(event) => setDrafts((current) => ({ ...current, [product.id]: { ...current[product.id], description: event.target.value } }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={draft?.isActive ?? true}
                      onChange={(event) => setDrafts((current) => ({ ...current, [product.id]: { ...current[product.id], isActive: event.target.checked } }))}
                    />
                    Show this product in the bookstore
                  </label>
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => void save(product.id)} disabled={saving === product.id}>
                      {saving === product.id ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : <><Save className="mr-2 h-4 w-4" /> Save changes</>}
                    </Button>
                    {savedProduct === product.id && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Saved — live on the site.</span>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="rounded-xl border-border">
        <CardContent className="p-4">
          <h2 className="text-sm font-semibold text-foreground">Purchase records</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Every Paystack reference with its secure-delivery state. Completed downloads are marked <strong>consumed</strong>.
          </p>
          {purchases.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No purchases recorded yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">State</th>
                    <th className="py-2 pr-3">Issued</th>
                    <th className="py-2">Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((row) => (
                    <tr key={row.reference} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-3 font-mono text-xs">{row.reference.slice(0, 20)}{row.reference.length > 20 ? "…" : ""}</td>
                      <td className="py-2 pr-3">{row.product_id === "the-endtimes-prophetic-guide-android-app" ? "Android bundle" : "Digital PDF"}</td>
                      <td className="py-2 pr-3"><StatusBadge status={row.state} /></td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{formatDateTime(row.issued_at)}</td>
                      <td className="py-2 text-xs text-muted-foreground">{row.consumed_at ? formatDateTime(row.consumed_at) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      <MediaPicker
        open={pickerFor !== null}
        onOpenChange={(open) => { if (!open) setPickerFor(null); }}
        onSelect={(url) => {
          if (!pickerFor) return;
          const productId = pickerFor;
          setDrafts((current) => ({ ...current, [productId]: { ...current[productId], coverImage: url } }));
          setPickerFor(null);
        }}
      />
    </div>
  );
}
