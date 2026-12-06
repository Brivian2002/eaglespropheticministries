"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { CalendarDays, ExternalLink, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminFetch, ErrorNote, formatDate, StatusBadge, toDateInputValue } from "@/components/admin/ui-bits";

interface AdminEvent {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  end_date: string | null;
  location: string;
  image_url: string | null;
  registration_link: string | null;
  featured: boolean;
  status: "draft" | "published" | "scheduled";
  updated_at: string;
}

interface EventForm {
  id?: string;
  title: string;
  description: string;
  eventDate: string;
  endDate: string;
  location: string;
  imageUrl: string;
  registrationLink: string;
  featured: boolean;
  status: "draft" | "published" | "scheduled";
}

const EMPTY: EventForm = { title: "", description: "", eventDate: "", endDate: "", location: "", imageUrl: "", registrationLink: "", featured: false, status: "draft" };

export function EventsManager() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EventForm>(EMPTY);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await adminFetch<{ events: AdminEvent[] }>("/api/admin/events");
    if (result.ok) setEvents(result.data.events);
    else setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const save = async () => {
    setFormError("");
    if (!form.title.trim()) {
      setFormError("A title is required.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title,
      description: form.description,
      eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : undefined,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
      location: form.location,
      imageUrl: form.imageUrl || undefined,
      registrationLink: form.registrationLink || undefined,
      featured: form.featured,
      status: form.status,
    };
    const result = form.id
      ? await adminFetch(`/api/admin/events/${form.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : await adminFetch("/api/admin/events", { method: "POST", body: JSON.stringify(payload) });
    if (result.ok) {
      setDialogOpen(false);
      await load();
    } else {
      setFormError(result.error);
    }
    setSaving(false);
  };

  const remove = async (event: AdminEvent) => {
    if (!window.confirm(`Delete “${event.title}”?`)) return;
    const result = await adminFetch(`/api/admin/events/${event.id}`, { method: "DELETE" });
    if (result.ok) await load();
    else setError(result.error);
  };

  const eventState = (event: AdminEvent): string => {
    if (event.status !== "published") return event.status;
    if (event.event_date && new Date(event.event_date).getTime() > Date.now()) return "published";
    return "published";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-playfair)] text-xl font-bold text-foreground">Events</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Published events appear in the “Upcoming Ministry Events” section of the public Events page.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button size="sm" className="bg-royal text-white hover:bg-royal-light" onClick={() => { setForm(EMPTY); setFormError(""); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New event
          </Button>
        </div>
      </div>

      <ErrorNote message={error} />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading events…</div>
      ) : events.length === 0 ? (
        <Card className="rounded-xl border-border"><CardContent className="p-10 text-center text-sm text-muted-foreground">
          No events yet. Create gatherings, conferences, and revival services with dates, venues, and flyers.
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <Card key={event.id} className="rounded-xl border-border">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                {event.image_url && (
                  <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border">
                    <Image src={event.image_url} alt="" fill sizes="96px" className="object-cover" unoptimized={event.image_url.startsWith("/api/")} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{event.title}</p>
                    <StatusBadge status={eventState(event)} />
                    {event.featured && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold-dark dark:text-gold">Featured</span>}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {formatDate(event.event_date)}{event.end_date ? ` — ${formatDate(event.end_date)}` : ""}</span>
                    {event.location && <span>{event.location}</span>}
                    {event.registration_link && (
                      <a href={event.registration_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-royal underline-offset-2 hover:underline dark:text-gold">
                        Registration <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                    setForm({
                      id: event.id,
                      title: event.title,
                      description: event.description,
                      eventDate: toDateInputValue(event.event_date),
                      endDate: toDateInputValue(event.end_date),
                      location: event.location,
                      imageUrl: event.image_url ?? "",
                      registrationLink: event.registration_link ?? "",
                      featured: event.featured,
                      status: event.status,
                    });
                    setFormError("");
                    setDialogOpen(true);
                  }} aria-label={`Edit ${event.title}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => void remove(event)} aria-label={`Delete ${event.title}`}>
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
          <DialogHeader><DialogTitle>{form.id ? "Edit event" : "New event"}</DialogTitle></DialogHeader>
          <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            <ErrorNote message={formError} />
            <div>
              <Label htmlFor="event-title">Title</Label>
              <Input id="event-title" value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="event-desc">Description</Label>
              <Textarea id="event-desc" value={form.description} onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))} rows={3} className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="event-date">Starts</Label>
                <Input id="event-date" type="datetime-local" value={form.eventDate} onChange={(e) => setForm((c) => ({ ...c, eventDate: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="event-end">Ends (optional)</Label>
                <Input id="event-end" type="datetime-local" value={form.endDate} onChange={(e) => setForm((c) => ({ ...c, endDate: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <div>
              <Label htmlFor="event-location">Venue / location</Label>
              <Input id="event-location" value={form.location} onChange={(e) => setForm((c) => ({ ...c, location: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="event-link">Registration link (optional)</Label>
              <Input id="event-link" value={form.registrationLink} onChange={(e) => setForm((c) => ({ ...c, registrationLink: e.target.value }))} placeholder="https://…" className="mt-1" />
            </div>
            <div>
              <Label>Event flyer</Label>
              <div className="mt-1 flex items-center gap-3">
                {form.imageUrl ? (
                  <span className="relative h-16 w-24 overflow-hidden rounded-lg border border-border">
                    <Image src={form.imageUrl} alt="" fill sizes="96px" className="object-cover" unoptimized={form.imageUrl.startsWith("/api/")} />
                  </span>
                ) : (
                  <span className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">No flyer</span>
                )}
                <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Choose from library</Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="event-status">Status</Label>
                <select id="event-status" value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value as EventForm["status"] }))} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                </select>
              </div>
              <div className="pt-5">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(e) => setForm((c) => ({ ...c, featured: e.target.checked }))} /> Feature on homepage</label>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving} className="bg-royal text-white hover:bg-royal-light">
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : "Save event"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(url) => setForm((c) => ({ ...c, imageUrl: url }))} />
    </div>
  );
}
