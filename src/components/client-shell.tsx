"use client";

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { AIChatWidget } from "@/components/ai-chat-widget";
import { FloatingSocialBar } from "@/components/floating-social-bar";
import { WelcomeSplash } from "@/components/welcome-splash";
import { PostReader } from "@/components/post-reader";
import { AnnouncementSurfaces } from "@/components/announcements";
import { BookPromoPopup } from "@/components/book-promo-popup";
import { usePathname } from "next/navigation";

/**
 * ClientShell wraps public pages with global client-only UI elements
 * that need to persist across route navigations. The admin dashboard
 * renders its own chrome and is excluded from the public shell.
 */
export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea = pathname?.startsWith("/admin") ?? false;

  if (isAdminArea) {
    return <div className="min-h-screen flex flex-col">{children}</div>;
  }

  return (
    <div className="prachite-site min-h-screen flex flex-col">
      <WelcomeSplash />
      <Header />

      <main className="flex-1">
        {children}
      </main>

      <Footer />
      <FloatingSocialBar />
      <AIChatWidget />
      <AnnouncementSurfaces />
      <BookPromoPopup />
      <PostReader />
    </div>
  );
}
