"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        setError(data?.error || "Sign in failed. Please try again.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#faf8f5] text-[#292523] lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden border-r border-[#eadfd8] px-10 py-9 lg:flex xl:px-16 xl:py-12">
        <Image
          src="/images/Ministeybanner.jpg"
          alt=""
          fill
          priority
          sizes="60vw"
          className="object-cover object-center opacity-30"
        />
        <div className="absolute inset-0 bg-[#123b32]/85" />
        <div className="absolute inset-0 hidden" />

        <Link href="/" className="relative z-10 flex w-fit items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF5318]">
          <span className="relative h-12 w-12 overflow-hidden rounded-full ring-1 ring-white/25">
            <Image src="/images/Ministrylogo.jpg" alt="" fill sizes="48px" className="object-cover" />
          </span>
          <span>
            <span className="block font-[var(--font-playfair)] text-sm font-semibold tracking-wide">Eagles Prophetic</span>
            <span className="mt-0.5 block text-[10px] uppercase tracking-[0.24em] text-white/55">Ministries</span>
          </span>
        </Link>

        <div className="relative z-10 max-w-xl pb-6 xl:pb-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#123b32]/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.17em] text-[#ff875d]">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure ministry workspace
          </div>
          <h1 className="font-[var(--font-playfair)] text-4xl font-semibold leading-[1.12] tracking-tight text-white xl:text-5xl">
            A clear space to serve the work.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/65 xl:text-base">
            Sign in to manage ministry teachings, gatherings, media and resources from one focused workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-2 text-[10px] font-medium uppercase tracking-[0.13em] text-white/55">
            {["Teachings", "Events", "Media", "Resources"].map((item) => (
              <span key={item} className="rounded-full border border-white/20 bg-white/10 px-3 py-2">{item}</span>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[10px] tracking-wide text-white/70">Preparing the Church for the Second Coming</p>
      </section>

      <section className="relative flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
        <div className="pointer-events-none absolute inset-0 hidden lg:hidden" />
        <div className="relative mx-auto w-full max-w-[420px]">
          <Link href="/" className="mb-10 flex w-fit items-center gap-2.5 lg:hidden">
            <span className="relative h-10 w-10 overflow-hidden rounded-full ring-1 ring-white/25">
              <Image src="/images/Ministrylogo.jpg" alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span>
              <span className="block font-[var(--font-playfair)] text-sm font-semibold">Eagles Prophetic</span>
              <span className="block text-[9px] uppercase tracking-[0.2em] text-[#756b65]">Ministries</span>
            </span>
          </Link>

          <div className="mb-8">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f6d4c5] bg-[#fff0e9] text-[#d94712]">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d94712]">Administrator access</p>
            <h2 className="mt-2 font-[var(--font-playfair)] text-3xl font-semibold tracking-tight text-[#701a35] sm:text-[2.1rem]">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-[#756b65]">Sign in to continue to your ministry workspace.</p>
          </div>

          <div className="rounded-2xl border border-[#ece5df] bg-white p-5 shadow-[0_24px_80px_rgba(72,43,29,0.10)] sm:p-7">
            {error && (
              <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label htmlFor="admin-password" className="text-xs font-medium text-[#514944]">Administrator password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 h-12 border-[#e5dbd4] bg-[#fffdfb] text-[#292523] placeholder:text-[#9b9089] focus-visible:border-[#EF5318]/60 focus-visible:ring-[#EF5318]/20"
                  placeholder="Enter your password"
                />
              </div>
              <Button
                type="submit"
                disabled={submitting || password.length === 0}
                className="h-12 w-full bg-[#EF5318] font-semibold text-white shadow-[0_8px_24px_rgba(239,83,24,0.16)] transition-colors hover:bg-[#d94712] disabled:opacity-45"
              >
                {submitting ? "Signing in…" : <><LockKeyhole className="mr-2 h-4 w-4" /> Sign in securely</>}
              </Button>
            </form>

            <div className="mt-5 flex items-start gap-2.5 border-t border-[#eee8e3] pt-4 text-xs leading-5 text-[#756b65]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2b8a5a]" />
              <p>Restricted to authorized ministry administrators. Sessions expire after 8 hours.</p>
            </div>
          </div>

          <Link href="/" className="mt-7 inline-flex items-center gap-2 text-xs text-[#756b65] transition-colors hover:text-[#ff875d]">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to the public website
          </Link>
        </div>
      </section>
    </main>
  );
}
