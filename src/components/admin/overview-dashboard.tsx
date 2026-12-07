"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Camera,
  CreditCard,
  FileText,
  Images,
  Loader2,
  Megaphone,
  Newspaper,
  RefreshCw,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminFetch, ErrorNote, formatDateTime, StatusBadge, formatGhs } from "@/components/admin/ui-bits";

interface OverviewStats {
  posts: { total: number | null; published: number | null; drafts: number | null; scheduled: number | null };
  events: { total: number | null; published: number | null; upcoming: number | null };
  videos: { total: number | null; visible: number | null };
  gallery: { total: number | null; visible: number | null; albums: number | null };
  announcements: { total: number | null; active: number | null };
  products: { total: number | null };
  purchases: { total: number | null; completed: number | null; active: number | null; available: boolean };
  media: { total: number | null };
}

interface OverviewData {
  role: string;
  stats: OverviewStats;
  products: { id: string; title: string; price: number; currency: string; category: string; isActive: boolean }[];
  bloggerPublished: number | null;
  bloggerError: string;
  databaseAvailable: boolean;
  moduleErrors: string[];
  recentTransactions: { reference: string; product_id: string; state: string; issued_at: string; consumed_at: string | null }[];
  purchasesAvailable: boolean;
  recentActivity: { kind: string; label: string; at: string; status: string }[];
  activityUnavailable: boolean;
}

const QUICK_LINKS = [
  { href: "/admin/posts", label: "Write a post", icon: FileText },
  { href: "/admin/videos", label: "Add a video", icon: Video },
  { href: "/admin/events", label: "Create an event", icon: CalendarDays },
  { href: "/admin/media", label: "Browse media", icon: Images },
];

function StatCard({ label, value, note, href, icon: Icon, tone }: { label: string; value: string | number; note: string; href: string; icon: React.ComponentType<{ className?: string }>; tone: "green" | "wine" | "gold" | "blue" }) {
  const tones = {
    green: "bg-[#e6f3eb] text-[#26734f] ring-[#c9e4d3]",
    wine: "bg-[#f7e9ee] text-[#701a35] ring-[#ead0da]",
    gold: "bg-[#fff0e9] text-[#d94712] ring-[#f9d4c4]",
    blue: "bg-[#edf3f8] text-[#496f91] ring-[#d7e5f0]",
  };
  return (
    <Link href={href}
      className="group rounded-xl border border-[#ece5df] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#e4c5b6] hover:bg-[#fffaf7]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-medium text-[#827873]">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ${tones[tone]}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-[26px] font-semibold leading-none tracking-tight text-[#292523]">{value}</p>
      <p className="mt-2 truncate text-[10px] text-[#8b817b]">{note}</p>
    </Link>
  );
}

export function OverviewDashboard() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<OverviewData>("/api/admin/overview");
    if (result.ok) setData(result.data);
    else setError(result.error);
    setLoading(false);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-label="Loading dashboard" aria-busy="true">
        <div className="h-36 animate-pulse rounded-2xl bg-[#eee8e3]" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl border border-[#f0ebe7] bg-white" />)}</div>
        <p className="sr-only"><Loader2 className="inline h-4 w-4 animate-spin" /> Loading live dashboard data…</p>
      </div>
    );
  }

  const stats = data?.stats;
  const isSuper = data?.role === "super";
  const cards = stats ? [
    { label: "Published teachings", href: "/admin/posts", value: data?.bloggerPublished ?? "—", note: data?.bloggerError ? "Blogger archive unavailable" : "Published-post count from Blogger", icon: Newspaper, tone: "wine" as const },
    { label: "Legacy drafts & scheduled", href: "/admin/posts", value: stats.posts.drafts === null || stats.posts.scheduled === null ? "—" : stats.posts.drafts + stats.posts.scheduled, note: stats.posts.drafts === null || stats.posts.scheduled === null ? "Database totals unavailable" : `${stats.posts.drafts} drafts · ${stats.posts.scheduled} scheduled in legacy storage`, icon: FileText, tone: "gold" as const },
    { label: "Videos on site", href: "/admin/videos", value: stats.videos.visible ?? "—", note: stats.videos.total === null ? "Database totals unavailable" : `Visible of ${stats.videos.total} records`, icon: Video, tone: "blue" as const },
    { label: "Gallery photos", href: "/admin/gallery", value: stats.gallery.visible ?? "—", note: stats.gallery.total === null || stats.gallery.albums === null ? "Database totals unavailable" : `${stats.gallery.albums} albums · ${stats.gallery.total} photos total`, icon: Camera, tone: "green" as const },
    { label: "Upcoming events", href: "/admin/events", value: stats.events.upcoming ?? "—", note: stats.events.published === null ? "Database totals unavailable" : `From ${stats.events.published} published events`, icon: CalendarDays, tone: "gold" as const },
    { label: "Active announcements", href: "/admin/announcements", value: stats.announcements.active ?? "—", note: stats.announcements.total === null ? "Database totals unavailable" : `From ${stats.announcements.total} announcements`, icon: Megaphone, tone: "wine" as const },
    { label: "Bookstore products", href: "/admin/bookstore", value: stats.products.total ?? "—", note: stats.products.total === null ? "Catalog count unavailable" : "Products in the ministry catalog", icon: BookOpen, tone: "green" as const },
    ...(isSuper ? [{ label: "Download access redeemed", href: "/admin/orders", value: stats.purchases.available ? stats.purchases.completed ?? "—" : "—", note: stats.purchases.available ? "Consumed download tickets · not payment totals" : "Ticket data unavailable", icon: CreditCard, tone: "blue" as const }] : []),
  ] : [];

  const volumes: { label: string; value: number; color: string }[] = [];
  if (data?.bloggerPublished !== null && data?.bloggerPublished !== undefined) volumes.push({ label: "Posts & teachings", value: data.bloggerPublished, color: "bg-[#701a35]" });
  if (stats?.videos.total !== null && stats?.videos.total !== undefined) volumes.push({ label: "Videos", value: stats.videos.total, color: "bg-[#6ea8dc]" });
  if (stats?.gallery.total !== null && stats?.gallery.total !== undefined) volumes.push({ label: "Photographs", value: stats.gallery.total, color: "bg-[#52a878]" });
  if (stats?.events.total !== null && stats?.events.total !== undefined) volumes.push({ label: "Events", value: stats.events.total, color: "bg-[#EF5318]" });
  const maxVolume = Math.max(1, ...volumes.map((item) => item.value));

  return (
    <div className="space-y-6 text-[#F7F8F4]">
      <section className="relative overflow-hidden rounded-2xl border border-[#ead9d1] bg-[#fffdfb] px-5 py-6 sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#EF5318]/[0.06] blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d94712]">Eagles Prophetic Ministries</p>
            <h1 className="mt-2 font-[var(--font-playfair)] text-2xl font-semibold tracking-tight text-[#701a35] sm:text-[30px]">Your ministry, in focus.</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6f6560]">A clear view of your published content, upcoming gatherings and ministry resources.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="border-[#e6ddd6] bg-white text-[#514944] hover:bg-[#f8f2ed] hover:text-[#701a35]">
              <RefreshCw className={`mr-2 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />Refresh data
            </Button>
            <Button size="sm" asChild className="bg-[#EF5318] text-white hover:bg-[#d94712]">
              <Link href="/" target="_blank">View website <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4"><ErrorNote message={error} /><Button variant="outline" size="sm" onClick={() => void load()} className="mt-3 border-white/15 text-[#403a36] hover:bg-white/10"><RefreshCw className="mr-2 h-3.5 w-3.5" />Retry</Button></div>}

      {cards.length > 0 && (
        <section aria-label="Website content summary">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-[#701a35]">Website at a glance</h2><p className="mt-1 text-xs text-[#8b817b]">Counts from ministry content and commerce records.</p></div>
            <span className={`hidden items-center gap-1.5 text-[10px] sm:inline-flex ${data?.databaseAvailable ? "text-[#26734f]" : "text-[#d94712]"}`}><span className={`h-1.5 w-1.5 rounded-full ${data?.databaseAvailable ? "bg-[#79c997]" : "bg-[#EF5318]"}`} />{data?.databaseAvailable ? "Live data" : "Partial data · database unavailable"}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => <StatCard key={card.label} {...card} />)}
          </div>
        </section>
      )}

      {data?.bloggerError && <ErrorNote message={`Blogger archive: ${data.bloggerError}`} />}
      {data?.moduleErrors.map((moduleError) => <ErrorNote key={moduleError} message={moduleError} />)}

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-[#ece5df] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-[#701a35]">Library overview</h2><p className="mt-1 text-xs text-[#8b817b]">Content records by section. Values are current totals.</p></div>
            <span className="rounded-md border border-[#ece5df] bg-[#faf7f4] px-2 py-1 text-[10px] text-[#8b817b]">ALL TIME</span>
          </div>
          {volumes.length ? <div className="mt-6 space-y-4">
            {volumes.map((item) => <div key={item.label}>
              <div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-[#655b56]">{item.label}</span><span className="font-medium tabular-nums text-[#292523]">{item.value}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#eee7e1]"><div className={`h-full rounded-full ${item.color}`} style={{ width: `${Math.max(item.value > 0 ? 4 : 0, item.value / maxVolume * 100)}%` }} /></div>
            </div>)}
          </div> : <p className="mt-5 text-sm text-[#756b65]">Content totals will appear when dashboard data is available.</p>}
        </section>

        <section className="rounded-xl border border-[#ece5df] bg-white p-5">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-[#701a35]">Quick actions</h2><p className="mt-1 text-xs text-[#8b817b]">Common publishing tasks</p></div><ArrowRight className="h-4 w-4 text-[#9a8e87]" /></div>
          <div className="mt-4 divide-y divide-[#eee8e3]">
            {QUICK_LINKS.map((link) => { const Icon = link.icon; return <Link key={link.href} href={link.href} className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff0e9] text-[#d94712]"><Icon className="h-4 w-4" /></span>
              <span className="flex-1 text-xs font-medium text-[#514944] group-hover:text-[#701a35]">{link.label}</span><ArrowUpRight className="h-3.5 w-3.5 text-[#9a8e87] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#d94712]" />
            </Link>; })}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-[#ece5df] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-[#701a35]">Recent ministry activity</h2><p className="mt-1 text-xs text-[#8b817b]">Latest events and announcement updates.</p></div><Link href="/admin/events" className="text-[11px] text-[#d94712] hover:text-[#a6330b]">Manage content</Link></div>
        {(data?.recentActivity ?? []).length === 0 ? <p className="rounded-lg border border-dashed border-[#e8dfd8] px-4 py-7 text-center text-xs text-[#8b817b]">{data?.activityUnavailable ? "Recent activity could not be loaded. Use Refresh data to try again." : "There are no recent event or announcement updates."}</p> : (
          <div className="divide-y divide-[#eee8e3]">
            {data?.recentActivity.map((activity, index) => <div key={`${activity.kind}-${index}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f5f0ec] text-[#746862]">{activity.kind === "Event" ? <CalendarDays className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-[#403a36]">{activity.label}</p><p className="mt-1 text-[10px] text-[#8b817b]">{activity.kind} · {formatDateTime(activity.at)}</p></div>
              <StatusBadge status={activity.status} />
            </div>)}
          </div>
        )}
      </section>

      {isSuper && <section className="rounded-xl border border-[#ece5df] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-[#701a35]">Recent purchases</h2><p className="mt-1 text-xs text-[#8b817b]">Recorded digital product activity.</p></div><Link href="/admin/orders" className="text-[11px] text-[#d94712] hover:text-[#a6330b]">Open orders</Link></div>
        {(data?.recentTransactions ?? []).length === 0 ? <p className="rounded-lg border border-dashed border-[#e8dfd8] px-4 py-7 text-center text-xs text-[#8b817b]">{data?.purchasesAvailable ? "No purchases are recorded in this view." : "Purchase records are unavailable while the database is offline."}</p> : <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-[#ece5df] text-[9px] uppercase tracking-[0.16em] text-[#8b817b]"><th className="py-2 pr-3 font-medium">Reference</th><th className="py-2 pr-3 font-medium">Product</th><th className="py-2 pr-3 font-medium">Status</th><th className="py-2 font-medium">Issued</th></tr></thead><tbody>{data?.recentTransactions.map((row) => <tr key={row.reference} className="border-b border-[#f0ebe7] last:border-0"><td className="py-3 pr-3 font-mono text-[10px] text-[#655b56]">{row.reference.slice(0, 17)}{row.reference.length > 17 ? "…" : ""}</td><td className="py-3 pr-3 text-[#514944]">{row.product_id === "the-endtimes-prophetic-guide-android-app" ? "Android bundle" : "Digital PDF"}</td><td className="py-3 pr-3"><StatusBadge status={row.state} /></td><td className="py-3 whitespace-nowrap text-[#8b817b]">{formatDateTime(row.issued_at)}</td></tr>)}</tbody></table></div>}
        {data && data.products.length > 0 && <p className="mt-4 border-t border-[#eee8e3] pt-3 text-[10px] text-[#8b817b]">Catalog: {data.products.map((p) => `${p.title} — ${formatGhs(p.price)}${p.isActive ? "" : " (hidden)"}`).join(" · ")}</p>}
      </section>}

      <footer className="pb-2 pt-1 text-center text-[10px] text-[#9a8e87]">Eagles Prophetic Ministries · Secure content workspace</footer>
    </div>
  );
}
