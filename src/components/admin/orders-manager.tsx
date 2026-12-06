"use client";
import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { adminFetch, ErrorNote, formatDateTime, formatGhs, StatusBadge } from "@/components/admin/ui-bits";

type Order = { reference: string; email: string; customer_name: string; product_title: string; amount: number; currency: string; status: string; paid_at: string };
type Result = { rows: Order[]; total: number; page: number; totalPages: number };

export function OrdersManager() {
  const [result, setResult] = useState<Result | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async (nextPage = page, nextSearch = search) => {
    setLoading(true); setError("");
    const res = await adminFetch<Result>(`/api/admin/orders?page=${nextPage}&pageSize=20&search=${encodeURIComponent(nextSearch)}`);
    if (res.ok) setResult(res.data); else setError(res.error);
    setLoading(false);
  }, [page, search]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  const refresh = async () => { setRefreshing(true); const res = await adminFetch<{ refreshed: number }>("/api/admin/orders", { method: "POST" }); if (!res.ok) setError(res.error); else await load(1, search); setRefreshing(false); };
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-[var(--font-playfair)] text-xl font-bold">Orders</h1><p className="mt-1 text-sm text-muted-foreground">Only Paystack purchases verified as successful and priced in GHS are shown.</p></div><Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}><RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />{refreshing ? "Refreshing…" : "Refresh Paystack"}</Button></div>
    <ErrorNote message={error} />
    <Card><CardContent className="p-4"><div className="flex max-w-xl gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search reference, email, product" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); void load(1, search); } }} /></div><Button variant="outline" onClick={() => { setPage(1); void load(1, search); }}>Search</Button></div>
      {loading ? <div className="flex justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading orders…</div> : result?.rows.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground"><th className="py-2 pr-3">Reference</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Date</th><th className="py-2">Status</th></tr></thead><tbody>{result.rows.map((order) => <tr key={order.reference} className="border-b last:border-0"><td className="py-2 pr-3 font-mono text-xs">{order.reference}</td><td className="py-2 pr-3">{order.customer_name || order.email}<div className="text-xs text-muted-foreground">{order.email}</div></td><td className="py-2 pr-3">{order.product_title}</td><td className="py-2 pr-3">{formatGhs(order.amount)} {order.currency}</td><td className="py-2 pr-3 text-xs text-muted-foreground">{formatDateTime(order.paid_at)}</td><td className="py-2"><StatusBadge status={order.status} /></td></tr>)}</tbody></table></div> : <p className="py-12 text-center text-sm text-muted-foreground">No verified orders found.</p>}
      {result && <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground"><span>{result.total} verified order(s)</span><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { const next = page - 1; setPage(next); void load(next, search); }}><ChevronLeft className="h-4 w-4" />Previous</Button><span>Page {result.page} of {result.totalPages}</span><Button variant="outline" size="sm" disabled={page >= result.totalPages} onClick={() => { const next = page + 1; setPage(next); void load(next, search); }}>Next<ChevronRight className="h-4 w-4" /></Button></div></div>}
    </CardContent></Card>
  </div>;
}
