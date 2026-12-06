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
  posts: { total: number; published: number; drafts: number; scheduled: number };
  events: { total: number; published: number; upcoming: number };
  videos: { total: number; visible: number };
  gallery: { total: number; visible: number; albums: number };
  announcements: { total: number; active: number };
  products: { total: number | null };
  purchases: { total: number; completed: number; active: number };
  media: { total: number };
}

interface OverviewData {
  role: string;
  stats: OverviewStats;
  products: { id: string; title: string; price: number; currency: string; category: string; isActive: boolean }[];
  bloggerPublished: number;
  bloggerError: string;
  moduleErrors: string[];
  recentTransactions: { reference: string; product_id: string; state: string; issued_at: string; consumed_at: string | null }[];
  recentActivity: { kind: string; label: string; at: string; status: string }[];
}

const QUICK_LINKS = [
  { href: "/admin/posts", label: "Write a post", icon: FileText },
  { href: "/admin/videos", label: "Add a video", icon: Video },
  { href: "/admin/events", label: "Create an event", icon: CalendarDays },
  { href: "/admin/media", label: "Browse media", icon: Images },
];

function StatCard({ label, value, note, href, icon: Icon, tone }: { label: string; value: string | number; note: string; href: string; icon: React.ComponentType<{ className?: string }>; tone: "green" | "wine" | "gold" | "blue" }) {
  const tones = {
    green: "bg-[#79c997]/10 text-[#8ad6a5] ring-[#79c997]/15",
    wine: "bg-[#b65373]/10 text-[#e08da5] ring-[#b65373]/15",
    gold: "bg-[#E9C85B]/10 text-[#E9C85B] ring-[#E9C85B]/15",
    blue: "bg-[#6ea8dc]/10 text-[#8fbce6] ring-[#6ea8dc]/15",
  };
  return (
    <Link href={href}
      className="group rounded-xl border border-white/[0.07] bg-[#18221d] p-4 transition hover:-translate-y-0.5 hover:border-white/[0.13] hover:bg-[#1b2821]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-medium text-white/50">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ${tones[tone]}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-[26px] font-semibold leading-none tracking-tight text-white">{value}</p>
      <p className="mt-2 truncate text-[10px] text-white/40">{note}</p>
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
        <div className="h-36 animate-pulse rounded-2xl bg-white/[0.05]" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl border border-white/[0.05] bg-white/[0.035]" />)}</div>
        <p className="sr-only"><Loader2 className="inline h-4 w-4 animate-spin" /> Loading live dashboard data…</p>
      </div>
    );
  }

  const stats = data?.stats;
  const isSuper = data?.role === "super";
  const cards = stats ? [
    { label: "Published teachings", href: "/admin/posts", value: `${stats.posts.published + (data?.bloggerError ? 0 : (data?.bloggerPublished ?? 0))}`, note: data?.bloggerError ? `${stats.posts.published} current · archive unavailable` : `${stats.posts.published} current · ${data?.bloggerPublished ?? 0} archive`, icon: Newspaper, tone: "wine" as const },
    { label: "Drafts & scheduled", href: "/admin/posts", value: `${stats.posts.drafts + stats.posts.scheduled}`, note: `${stats.posts.drafts} drafts · ${stats.posts.scheduled} scheduled`, icon: FileText, tone: "gold" as const },
    { label: "Videos on site", href: "/admin/videos", value: stats.videos.visible, note: `Visible of ${stats.videos.total} records`, icon: Video, tone: "blue" as const },
    { label: "Gallery photos", href: "/admin/gallery", value: stats.gallery.visible, note: `${stats.gallery.albums} albums · ${stats.gallery.total} photos total`, icon: Camera, tone: "green" as const },
    { label: "Upcoming events", href: "/admin/events", value: stats.events.upcoming, note: `From ${stats.events.published} published events`, icon: CalendarDays, tone: "gold" as const },
    { label: "Active announcements", href: "/admin/announcements", value: stats.announcements.active, note: `From ${stats.announcements.total} announcements`, icon: Megaphone, tone: "wine" as const },
    { label: "Bookstore products", href: "/admin/bookstore", value: stats.products.total ?? "—", note: stats.products.total === null ? "Catalog count unavailable" : "Products in the ministry catalog", icon: BookOpen, tone: "green" as const },
    ...(isSuper ? [{ label: "Successful purchases", href: "/admin/orders", value: stats.purchases.completed, note: `From ${stats.purchases.total} purchase records`, icon: CreditCard, tone: "blue" as const }] : []),
  ] : [];

  const volumes = stats ? [
    { label: "Posts & teachings", value: stats.posts.total, color: "bg-[#b65373]" },
    { label: "Videos", value: stats.videos.total, color: "bg-[#73b9dc]" },
    { label: "Photographs", value: stats.gallery.total, color: "bg-[#77c592]" },
    { label: "Events", value: stats.events.total, color: "bg-[#E9C85B]" },
  ] : [];
  const maxVolume = Math.max(1, ...volumes.map((item) => item.value));

  return (
    <div className="space-y-6 text-[#F7F8F4]">
      <section className="relative overflow-hidden rounded-2xl border border-[#E9C85B]/15 bg-gradient-to-r from-[#26382d] via-[#1b2922] to-[#2b1d26] px-5 py-6 sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#E9C85B]/[0.06] blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E9C85B]">Eagles Prophetic Ministries</p>
            <h1 className="mt-2 font-[var(--font-playfair)] text-2xl font-semibold tracking-tight text-white sm:text-[30px]">Your ministry, in focus.</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">A clear view of your published content, upcoming gatherings and ministry resources.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="border-white/15 bg-white/[0.04] text-white/80 hover:bg-white/10 hover:text-white">
              <RefreshCw className={`mr-2 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />Refresh data
            </Button>
            <Button size="sm" asChild className="bg-[#E9C85B] text-[#182119] hover:bg-[#F3D982]">
              <Link href="/" target="_blank">View website <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {error && <div className="rounded-xl border border-red-400/20 bg-red-950/30 p-4"><ErrorNote message={error} /><Button variant="outline" size="sm" onClick={() => void load()} className="mt-3 border-white/15 text-white/80 hover:bg-white/10"><RefreshCw className="mr-2 h-3.5 w-3.5" />Retry</Button></div>}

      {cards.length > 0 && (
        <section aria-label="Website content summary">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-white/90">Website at a glance</h2><p className="mt-1 text-xs text-white/40">Counts from ministry content and commerce records.</p></div>
            <span className="hidden items-center gap-1.5 text-[10px] text-[#9ed4ad] sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-[#79c997]" />Live data</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => <StatCard key={card.label} {...card} />)}
          </div>
        </section>
      )}

      {data?.bloggerError && <ErrorNote message={`Blogger archive: ${data.bloggerError}`} />}
      {data?.moduleErrors.map((moduleError) => <ErrorNote key={moduleError} message={moduleError} />)}

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-white/[0.07] bg-[#18221d] p-5">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-white/90">Library overview</h2><p className="mt-1 text-xs text-white/40">Content records by section. Values are current totals.</p></div>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.035] px-2 py-1 text-[10px] text-white/40">ALL TIME</span>
          </div>
          {volumes.length ? <div className="mt-6 space-y-4">
            {volumes.map((item) => <div key={item.label}>
              <div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-white/65">{item.label}</span><span className="font-medium tabular-nums text-white/85">{item.value}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className={`h-full rounded-full ${item.color}`} style={{ width: `${Math.max(item.value > 0 ? 4 : 0, item.value / maxVolume * 100)}%` }} /></div>
            </div>)}
          </div> : <p className="mt-5 text-sm text-white/45">Content totals will appear when dashboard data is available.</p>}
        </section>

        <section className="rounded-xl border border-white/[0.07] bg-[#18221d] p-5">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-white/90">Quick actions</h2><p className="mt-1 text-xs text-white/40">Common publishing tasks</p></div><ArrowRight className="h-4 w-4 text-white/30" /></div>
          <div className="mt-4 divide-y divide-white/[0.06]">
            {QUICK_LINKS.map((link) => { const Icon = link.icon; return <Link key={link.href} href={link.href} className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9C85B]/[0.09] text-[#E9C85B]"><Icon className="h-4 w-4" /></span>
              <span className="flex-1 text-xs font-medium text-white/70 group-hover:text-white">{link.label}</span><ArrowUpRight className="h-3.5 w-3.5 text-white/25 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#E9C85B]" />
            </Link>; })}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-white/[0.07] bg-[#18221d] p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-white/90">Recent ministry activity</h2><p className="mt-1 text-xs text-white/40">Latest events and announcement updates.</p></div><Link href="/admin/events" className="text-[11px] text-[#E9C85B] hover:text-[#F3D982]">Manage content</Link></div>
        {(data?.recentActivity ?? []).length === 0 ? <p className="rounded-lg border border-dashed border-white/10 px-4 py-7 text-center text-xs text-white/40">No recent events or announcements were returned.</p> : (
          <div className="divide-y divide-white/[0.06]">
            {data?.recentActivity.map((activity, index) => <div key={`${activity.kind}-${index}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-white/55">{activity.kind === "Event" ? <CalendarDays className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-white/80">{activity.label}</p><p className="mt-1 text-[10px] text-white/40">{activity.kind} · {formatDateTime(activity.at)}</p></div>
              <StatusBadge status={activity.status} />
            </div>)}
          </div>
        )}
      </section>

      {isSuper && <section className="rounded-xl border border-white/[0.07] bg-[#18221d] p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-white/90">Recent purchases</h2><p className="mt-1 text-xs text-white/40">Recorded digital product activity.</p></div><Link href="/admin/orders" className="text-[11px] text-[#E9C85B] hover:text-[#F3D982]">Open orders</Link></div>
        {(data?.recentTransactions ?? []).length === 0 ? <p className="rounded-lg border border-dashed border-white/10 px-4 py-7 text-center text-xs text-white/40">No purchases are recorded in this view.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-white/[0.08] text-[9px] uppercase tracking-[0.16em] text-white/35"><th className="py-2 pr-3 font-medium">Reference</th><th className="py-2 pr-3 font-medium">Product</th><th className="py-2 pr-3 font-medium">Status</th><th className="py-2 font-medium">Issued</th></tr></thead><tbody>{data?.recentTransactions.map((row) => <tr key={row.reference} className="border-b border-white/[0.05] last:border-0"><td className="py-3 pr-3 font-mono text-[10px] text-white/65">{row.reference.slice(0, 17)}{row.reference.length > 17 ? "…" : ""}</td><td className="py-3 pr-3 text-white/70">{row.product_id === "the-endtimes-prophetic-guide-android-app" ? "Android bundle" : "Digital PDF"}</td><td className="py-3 pr-3"><StatusBadge status={row.state} /></td><td className="py-3 whitespace-nowrap text-white/40">{formatDateTime(row.issued_at)}</td></tr>)}</tbody></table></div>}
        {data && data.products.length > 0 && <p className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] text-white/40">Catalog: {data.products.map((p) => `${p.title} — ${formatGhs(p.price)}${p.isActive ? "" : " (hidden)"}`).join(" · ")}</p>}
      </section>}

      <footer className="pb-2 pt-1 text-center text-[10px] text-white/25">Eagles Prophetic Ministries · Secure content workspace</footer>
    </div>
  );
}
