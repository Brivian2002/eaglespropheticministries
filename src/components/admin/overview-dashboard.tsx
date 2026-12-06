"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  Camera,
  CreditCard,
  FileText,
  Images,
  Loader2,
  Megaphone,
  RefreshCw,
  Video,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { adminFetch, ErrorNote, formatDateTime, StatusBadge, formatGhs } from "@/components/admin/ui-bits";

interface OverviewStats {
  posts: { total: number; published: number; drafts: number; scheduled: number };
  events: { total: number; published: number; upcoming: number };
  videos: { total: number; visible: number };
  gallery: { total: number; visible: number; albums: number };
  announcements: { total: number; active: number };
  products: { total: number };
  purchases: { total: number; completed: number; active: number };
  media: { total: number };
}

interface OverviewData {
  role: string;
  stats: OverviewStats;
  products: { id: string; title: string; price: number; currency: string; category: string; isActive: boolean }[];
  bloggerPublished: number;
  bloggerError: string;
  recentTransactions: { reference: string; product_id: string; state: string; issued_at: string; consumed_at: string | null }[];
  recentActivity: { kind: string; label: string; at: string; status: string }[];
}

const QUICK_LINKS = [
  { href: "/admin/posts", label: "Blog & Teachings", icon: FileText, hint: "Write, schedule, publish" },
  { href: "/admin/videos", label: "Video Manager", icon: Video, hint: "Add YouTube messages" },
  { href: "/admin/gallery", label: "Photo Gallery", icon: Camera, hint: "Upload and organize" },
  { href: "/admin/events", label: "Events", icon: CalendarDays, hint: "Gatherings and flyers" },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, hint: "Banners and popups" },
  { href: "/admin/bookstore", label: "Bookstore", icon: BookOpen, hint: "Products and purchases" },
  { href: "/admin/media", label: "Media Library", icon: Images, hint: "Shared images" },
  { href: "/admin/settings", label: "Settings", icon: CreditCard, hint: "Promos and homepage" },
];

export function OverviewDashboard() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<OverviewData>("/api/admin/overview");
    if (result.ok) {
      setData(result.data);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading dashboard…
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <ErrorNote message={error} />
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="mr-2 h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  const stats = data?.stats;
  const isSuper = data?.role === "super";

  const cards = [
    { label: "Published articles", value: `${stats?.posts.published ?? 0}${data?.bloggerPublished ? ` + ${data.bloggerPublished} archived` : ""}`, icon: FileText, href: "/admin/posts" },
    { label: "Drafts / scheduled", value: `${stats?.posts.drafts ?? 0} / ${stats?.posts.scheduled ?? 0}`, icon: FileText, href: "/admin/posts" },
    { label: "Videos on site", value: `${stats?.videos.visible ?? 0} of ${stats?.videos.total ?? 0}`, icon: Video, href: "/admin/videos" },
    { label: "Gallery photos", value: `${stats?.gallery.visible ?? 0} in ${stats?.gallery.albums ?? 0} albums`, icon: Camera, href: "/admin/gallery" },
    { label: "Upcoming events", value: `${stats?.events.upcoming ?? 0} of ${stats?.events.published ?? 0} live`, icon: CalendarDays, href: "/admin/events" },
    { label: "Active announcements", value: `${stats?.announcements.active ?? 0} of ${stats?.announcements.total ?? 0}`, icon: Megaphone, href: "/admin/announcements" },
    { label: "Bookstore products", value: `${stats?.products.total ?? 0}`, icon: BookOpen, href: "/admin/bookstore" },
    ...(isSuper
      ? [{ label: "Successful purchases", value: `${stats?.purchases.completed ?? 0} of ${stats?.purchases.total ?? 0}`, icon: CreditCard, href: "/admin/bookstore" }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything published here appears live on the public website.
          {isSuper ? "" : " You are signed in with editor permissions."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}>
              <Card className="h-full rounded-xl border-border transition-shadow hover:shadow-md">
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-royal/10">
                    <Icon className="h-4.5 w-4.5 text-royal dark:text-gold" />
                  </span>
                  <div>
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                    <p className="mt-0.5 text-lg font-bold text-foreground">{card.value}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {data?.bloggerError && <ErrorNote message={`Blogger archive: ${data.bloggerError}`} />}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Quick actions */}
        <Card className="rounded-xl border-border">
          <CardContent className="p-4">
            <h2 className="text-sm font-semibold text-foreground">Quick actions</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group rounded-lg border border-border p-3 text-center transition-colors hover:border-gold/50 hover:bg-muted/50"
                  >
                    <Icon className="mx-auto h-4 w-4 text-royal dark:text-gold" />
                    <span className="mt-1.5 block text-xs font-medium text-foreground">{link.label}</span>
                    <span className="mt-0.5 hidden text-[10px] text-muted-foreground group-hover:block">{link.hint}</span>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="rounded-xl border-border">
          <CardContent className="p-4">
            <h2 className="text-sm font-semibold text-foreground">Recent administrative activity</h2>
            <div className="mt-3 space-y-2.5">
              {(data?.recentActivity ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No content changes recorded yet.</p>
              ) : (
                data?.recentActivity.map((activity, index) => (
                  <div key={`${activity.kind}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{activity.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {activity.kind} · {formatDateTime(activity.at)}
                      </p>
                    </div>
                    <StatusBadge status={activity.status} />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {isSuper && (
        <Card className="rounded-xl border-border">
          <CardContent className="p-4">
            <h2 className="text-sm font-semibold text-foreground">Recent transactions</h2>
            {(data?.recentTransactions ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No purchases recorded yet. Completed Paystack transactions appear here with their delivery state.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 pr-3">Reference</th>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">State</th>
                      <th className="py-2">Issued</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.recentTransactions.map((row) => (
                      <tr key={row.reference} className="border-b border-border/50 last:border-0">
                        <td className="py-2 pr-3 font-mono text-xs">{row.reference.slice(0, 18)}{row.reference.length > 18 ? "…" : ""}</td>
                        <td className="py-2 pr-3">{row.product_id === "the-endtimes-prophetic-guide-android-app" ? "Android bundle" : "Digital PDF"}</td>
                        <td className="py-2 pr-3"><StatusBadge status={row.state} /></td>
                        <td className="py-2 text-xs text-muted-foreground">{formatDateTime(row.issued_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {data && data.products.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Catalog: {data.products.map((p) => `${p.title} — ${formatGhs(p.price)}${p.isActive ? "" : " (hidden)"}`).join(" · ")}
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
