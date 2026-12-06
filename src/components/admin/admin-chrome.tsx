"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Camera, CreditCard, Images, LayoutDashboard, Library, LogOut, Megaphone, Menu, Newspaper, Settings2, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  superOnly?: boolean;
}

const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "WORKSPACE", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true }] },
  { label: "PUBLISH", items: [
    { href: "/admin/posts", label: "Posts & Teachings", icon: Newspaper },
    { href: "/admin/videos", label: "Video Library", icon: Video },
    { href: "/admin/gallery", label: "Photo Gallery", icon: Camera },
    { href: "/admin/events", label: "Events", icon: CalendarDays },
    { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  ] },
  { label: "MANAGE", items: [
    { href: "/admin/media", label: "Media Library", icon: Images },
    { href: "/admin/bookstore", label: "Bookstore", icon: Library, superOnly: true },
    { href: "/admin/orders", label: "Orders", icon: CreditCard, superOnly: true },
    { href: "/admin/settings", label: "Website settings", icon: Settings2, superOnly: true },
  ] },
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
          /* Server-side authorization remains authoritative. */
        }
      })();
    }, 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);

  const signOut = async () => {
    setSigningOut(true);
    try { await fetch("/api/admin/login", { method: "DELETE" }); }
    finally { router.replace("/admin/login"); router.refresh(); }
  };

  return (
    <div className="admin-shell min-h-screen bg-[#101713] text-[#F7F8F4]">
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside
          className={cn(
            "admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-white/[0.07] bg-[#121a16] px-4 py-5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            menuOpen ? "translate-x-0" : "-translate-x-full",
          )}
          aria-label="Admin sections"
        >
          <Link href="/admin" className="mb-8 flex items-center gap-3 rounded-xl px-2 py-1.5" onClick={() => setMenuOpen(false)}>
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-[#E9C85B]/50">
              <Image src="/images/Ministrylogo.jpg" alt="Eagles Prophetic Ministries" fill sizes="40px" className="object-cover" />
            </span>
            <span className="min-w-0">
              <span className="block font-[var(--font-playfair)] text-sm font-semibold tracking-wide text-white">Eagles Prophetic</span>
              <span className="mt-0.5 block text-[10px] uppercase tracking-[0.22em] text-white/45">Ministry workspace</span>
            </span>
          </Link>

          <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto" aria-label="Dashboard navigation">
            {GROUPS.map((group) => {
              const items = group.items.filter((item) => !item.superOnly || role === "super");
              if (!items.length) return null;
              return (
                <section key={group.label}>
                  <h2 className="mb-2 px-3 text-[9px] font-semibold tracking-[0.2em] text-white/35">{group.label}</h2>
                  <div className="space-y-1">
                    {items.map((item) => {
                      const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                      const Icon = item.icon;
                      return (
                        <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined}
                          className={cn("group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
                            active ? "bg-[#24352b] text-[#F3D982] shadow-[inset_2px_0_0_#E9C85B]" : "text-white/60 hover:bg-white/[0.045] hover:text-white")}
                        >
                          <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "text-[#E9C85B]" : "text-white/45 group-hover:text-white/80")} />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </nav>

          <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3">
            <p className="text-xs font-medium text-white/85">EPM Admin</p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/45">{role === "editor" ? "Editor access" : "Your ministry content, in one place."}</p>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5">
              <Link href="/" target="_blank" className="text-[11px] text-[#E9C85B] hover:text-[#F3D982]">View public site</Link>
              <span className="h-1.5 w-1.5 rounded-full bg-[#86C99A]" aria-label="Workspace ready" />
            </div>
          </div>
        </aside>

        {menuOpen && <button className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="admin-topbar sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/[0.07] bg-[#101713]/90 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="text-white/70 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Eagles Prophetic Ministries</p>
                <p className="mt-0.5 text-sm font-medium text-white/90">{pathname === "/admin" ? "Workspace overview" : "Content workspace"}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <ThemeToggle className="!border-white/10 !bg-white/[0.04] !text-white/70 hover:!bg-white/10" />
              <Button variant="ghost" size="sm" onClick={() => void signOut()} disabled={signingOut} className="text-white/70 hover:bg-white/10 hover:text-white">
                <LogOut className="mr-1.5 h-4 w-4" /><span className="hidden sm:inline">{signingOut ? "Signing out…" : "Sign out"}</span>
              </Button>
            </div>
          </header>
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
            <div className="mx-auto w-full max-w-[1360px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
