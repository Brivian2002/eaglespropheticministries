"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  Camera,
  CreditCard,
  Images,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  Newspaper,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact: boolean;
  superOnly: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true, superOnly: false },
  { href: "/admin/posts", label: "Blog & Teachings", icon: Newspaper, exact: false, superOnly: false },
  { href: "/admin/videos", label: "Video Manager", icon: Video, exact: false, superOnly: false },
  { href: "/admin/gallery", label: "Photo Gallery", icon: Camera, exact: false, superOnly: false },
  { href: "/admin/events", label: "Events", icon: CalendarDays, exact: false, superOnly: false },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, exact: false, superOnly: false },
  { href: "/admin/media", label: "Media Library", icon: Images, exact: false, superOnly: false },
  { href: "/admin/bookstore", label: "Bookstore", icon: Library, exact: false, superOnly: true },
  { href: "/admin/settings", label: "Settings", icon: CreditCard, exact: false, superOnly: true },
];

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      (async () => {
        try {
          const response = await fetch("/api/admin/session", { cache: "no-store" });
          const data = await response.json().catch(() => null);
          if (!cancelled && data?.authenticated) setRole(data.role ?? "editor");
        } catch {
          /* navigation stays with default items */
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/admin/login", { method: "DELETE" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  const visibleItems = NAV_ITEMS.filter((item) => !item.superOnly || role === "super");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link href="/admin" className="font-[var(--font-playfair)] text-sm font-bold text-foreground">
              EPM Admin
            </Link>
            <span className="hidden rounded-full bg-royal/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-royal dark:text-gold sm:inline">
              {role === "super" ? "Administrator" : role === "editor" ? "Editor" : "Dashboard"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
              <Link href="/" target="_blank">View site</Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()} disabled={signingOut}>
              <LogOut className="mr-1.5 h-4 w-4" />
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1500px] gap-5 px-4 py-6 lg:px-6">
        {/* Sidebar */}
        <aside
          className={cn(
            "w-60 shrink-0 flex-col gap-1 rounded-2xl border border-border bg-card p-3 shadow-sm lg:sticky lg:top-20 lg:flex lg:h-[calc(100vh-6rem)] lg:self-start",
            menuOpen ? "fixed inset-x-4 top-16 z-30 flex rounded-2xl border border-border bg-card p-3 shadow-xl" : "hidden"
          )}
          aria-label="Admin sections"
        >
          {visibleItems.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 rounded-2xl border border-border bg-card/35 p-4 shadow-sm sm:p-6">{children}</main>
      </div>
    </div>
  );
}
