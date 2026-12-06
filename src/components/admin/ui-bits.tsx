"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export async function adminFetch<T>(
  url: string,
  options?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15_000);
  const headers = new Headers(options?.headers);
  if (options?.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  try {
    const response = await fetch(url, {
      ...options,
      cache: "no-store",
      headers,
      signal: options?.signal ?? controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) return { ok: false, error: (data as { error?: string } | null)?.error || `Request failed (${response.status}).` };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: controller.signal.aborted
      ? "This request is taking too long. Check the connection and try again."
      : "Network error. Please check your connection." };
  } finally { window.clearTimeout(timeout); }
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-emerald-600/10 text-emerald-700 border-emerald-600/30 dark:text-emerald-400",
    draft: "bg-amber-600/10 text-amber-700 border-amber-600/30 dark:text-amber-400",
    scheduled: "bg-sky-600/10 text-sky-700 border-sky-600/30 dark:text-sky-400",
    active: "bg-emerald-600/10 text-emerald-700 border-emerald-600/30 dark:text-emerald-400",
    off: "bg-muted text-muted-foreground border-border",
    completed: "bg-emerald-600/10 text-emerald-700 border-emerald-600/30 dark:text-emerald-400",
    issued: "bg-sky-600/10 text-sky-700 border-sky-600/30 dark:text-sky-400",
    streaming: "bg-amber-600/10 text-amber-700 border-amber-600/30 dark:text-amber-400",
    consumed: "bg-emerald-600/10 text-emerald-700 border-emerald-600/30 dark:text-emerald-400",
    expired: "bg-red-600/10 text-red-700 border-red-600/30 dark:text-red-400",
  };
  return (
    <Badge variant="outline" className={cn("rounded-full text-[10px] uppercase tracking-wider", styles[status] ?? styles.draft)}>
      {status}
    </Badge>
  );
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(value);
  }
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(value);
  }
}

export function formatGhs(pesewas: number): string {
  return `GHS ${(pesewas / 100).toFixed(2)}`;
}

export function toDateInputValue(date: Date | string | null | undefined): string {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 p-2.5 text-sm text-red-600">
      {message}
    </p>
  );
}

export function SavedNote({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-sm text-emerald-700 dark:text-emerald-400">
      Saved. Changes are live on the website.
    </p>
  );
}
