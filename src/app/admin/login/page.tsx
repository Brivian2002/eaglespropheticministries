"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    <main className="flex min-h-[80vh] items-center justify-center px-4 py-16">
      <Card className="w-full max-w-md rounded-2xl border-gold/25 shadow-lg">
        <CardContent className="p-7">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-royal/10">
              <ShieldCheck className="h-6 w-6 text-royal" />
            </div>
            <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">
              Ministry Dashboard
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Restricted area for authorized ministry administrators.
            </p>
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="admin-password">Administrator password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1"
                placeholder="Enter the admin password"
              />
            </div>
            <Button type="submit" disabled={submitting || password.length === 0} className="w-full bg-royal py-5 font-semibold text-white hover:bg-royal-light">
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in…</> : <><Lock className="mr-2 h-4 w-4" /> Sign in securely</>}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            Sessions expire after 8 hours. Set the <code className="rounded bg-muted px-1 py-0.5">ADMIN_PASSWORD</code> environment
            variable in Vercel to enable access.
          </p>
          <p className="mt-3 text-center text-xs">
            <Link href="/" className="text-muted-foreground underline-offset-2 hover:underline">
              Return to the public website
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
