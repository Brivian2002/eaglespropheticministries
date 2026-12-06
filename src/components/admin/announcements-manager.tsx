"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminFetch, ErrorNote, formatDateTime, StatusBadge, toDateInputValue } from "@/components/admin/ui-bits";

interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  display_type: "popup" | "banner" | "home_notice";
  priority: "normal" | "important";
  start_at: string | null;
  end_at: string | null;
  active: boolean;
  updated_at: string;
}

interface AnnouncementForm {
  id?: string;
  title: string;
  message: string;
  imageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  displayType: "popup" | "banner" | "home_notice";
  priority: "normal" | "important";
  startAt: string;
  endAt: string;
  active: boolean;
}

const EMPTY: AnnouncementForm = {
  title: "", message: "", imageUrl: "", ctaLabel: "", ctaUrl: "",
  displayType: "popup", priority: "normal", startAt: "", endAt: "", active: true,
};

const TYPE_LABELS: Record<AdminAnnouncement["display_type"], string> = {
  popup: "Popup",
  banner: "Site-wide bar",
  home_notice: "Homepage notice",
};

export function AnnouncementsManager() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AnnouncementForm>(EMPTY);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ announcements: AdminAnnouncement[] }>("/api/admin/announcements");
    if (result.ok) setItems(result.data.announcements);
    else setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const save = async () => {
    setFormError("");
    if (!form.title.trim() || !form.message.trim()) {
      setFormError("A title and message are required.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title,
      message: form.message,
      imageUrl: form.imageUrl || undefined,
      ctaLabel: form.ctaLabel || undefined,
      ctaUrl: form.ctaUrl || undefined,
      displayType: form.displayType,
      priority: form.priority,
      startAt: form.startAt ? new Date(form.startAt).toISOString() : undefined,
      endAt: form.endAt ? new Date(form.endAt).toISOString() : undefined,
      active: form.active,
    };
    const result = form.id
      ? await adminFetch("/api/admin/announcements", { method: "PUT", body: JSON.stringify({ ...payload, id: form.id }) })
      : await adminFetch("/api/admin/announcements", { method: "POST", body: JSON.stringify(payload) });
    if (result.ok) {
      setDialogOpen(false);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(false);
  };

  const remove = async (item: AdminAnnouncement) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    const result = await adminFetch(`/api/admin/announcements?id=${item.id}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  const isLive = (item: AdminAnnouncement) => {
    if (!item.active) return false;
    const now = Date.now();
    if (item.start_at && new Date(item.start_at).getTime() > now) return false;
    if (item.end_at && new Date(item.end_at).getTime() < now) return false;
    return true;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Announcements</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Popups, the site-wide bar, and homepage notices — published here appear on the website immediately and expire automatically.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => { setForm(EMPTY); setFormError(""); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New announcement
          </Button>
        </div>
      </div>

      <ErrorNote message={error} />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading announcements…</div>
      ) : items.length === 0 ? (
        <Card className="rounded-xl border-border"><CardContent className="p-10 text-center text-sm text-muted-foreground">
          No announcements yet. Create one to greet visitors with news, campaign banners, or important notices.
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="rounded-xl border-border">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <StatusBadge status={isLive(item) ? "active" : "off"} />
                    <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {TYPE_LABELS[item.display_type]}
                    </span>
                    {item.priority === "important" && (
                      <span className="rounded-full bg-royal/10 px-2 py-0.5 text-[10px] font-semibold text-royal dark:text-gold">Important</span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.start_at ? `From ${formatDateTime(item.start_at)}` : "No start date"} · {item.end_at ? `until ${formatDateTime(item.end_at)}` : "no expiry"} · updated {formatDateTime(item.updated_at)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                    setForm({
                      id: item.id,
                      title: item.title,
                      message: item.message,
                      imageUrl: item.image_url ?? "",
                      ctaLabel: item.cta_label ?? "",
                      ctaUrl: item.cta_url ?? "",
                      displayType: item.display_type,
                      priority: item.priority,
                      startAt: toDateInputValue(item.start_at),
                      endAt: toDateInputValue(item.end_at),
                      active: item.active,
                    });
                    setFormError("");
                    setDialogOpen(true);
                  }} aria-label={`Edit ${item.title}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => void remove(item)} aria-label={`Delete ${item.title}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{form.id ? "Edit announcement" : "New announcement"}</DialogTitle></DialogHeader>
          <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            <ErrorNote message={formError} />
            <div>
              <Label htmlFor="ann-title">Title</Label>
              <Input id="ann-title" value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ann-message">Message</Label>
              <Textarea id="ann-message" value={form.message} onChange={(e) => setForm((c) => ({ ...c, message: e.target.value }))} rows={3} className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ann-type">Display type</Label>
                <select id="ann-type" value={form.displayType} onChange={(e) => setForm((c) => ({ ...c, displayType: e.target.value as AnnouncementForm["displayType"] }))} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="popup">Popup</option>
                  <option value="banner">Site-wide announcement bar</option>
                  <option value="home_notice">Homepage notice card</option>
                </select>
              </div>
              <div>
                <Label htmlFor="ann-priority">Priority</Label>
                <select id="ann-priority" value={form.priority} onChange={(e) => setForm((c) => ({ ...c, priority: e.target.value as AnnouncementForm["priority"] }))} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ann-start">Show from</Label>
                <Input id="ann-start" type="datetime-local" value={form.startAt} onChange={(e) => setForm((c) => ({ ...c, startAt: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="ann-end">Expires</Label>
                <Input id="ann-end" type="datetime-local" value={form.endAt} onChange={(e) => setForm((c) => ({ ...c, endAt: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ann-cta">Button label (optional)</Label>
                <Input id="ann-cta" value={form.ctaLabel} onChange={(e) => setForm((c) => ({ ...c, ctaLabel: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="ann-cta-url">Button link</Label>
                <Input id="ann-cta-url" value={form.ctaUrl} onChange={(e) => setForm((c) => ({ ...c, ctaUrl: e.target.value }))} placeholder="/bookstore" className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Image (optional)</Label>
              <div className="mt-1 flex items-center gap-3">
                {form.imageUrl ? (
                  <span className="relative h-16 w-24 overflow-hidden rounded-lg border border-border">
                    { }
                    <img src={form.imageUrl} alt="" className="h-full w-full object-cover" />
                  </span>
                ) : (
                  <span className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">No image</span>
                )}
                <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Choose from library</Button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm((c) => ({ ...c, active: e.target.checked }))} /> Enabled (visitors see it while inside the date window)</label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving} className="bg-royal text-white hover:bg-royal-light">
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : "Save announcement"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(url) => setForm((c) => ({ ...c, imageUrl: url }))} />
    </div>
  );
}
