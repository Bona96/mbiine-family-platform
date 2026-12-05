"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Plus, X } from "lucide-react";
import { saveFamilyEvent } from "@/actions/event-admin";

function getDefaultKampalaDateTime(): string {
  const now = new Date();
  const kampalaMs = now.getTime() + 3 * 60 * 60 * 1000;
  return new Date(kampalaMs).toISOString().slice(0, 16);
}

export function CreateEventModal() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState(getDefaultKampalaDateTime);
  const [location, setLocation] = useState("Mbiine Family Home");
  const [currency, setCurrency] = useState("UGX");
  const [description, setDescription] = useState("");
  const [footerNote, setFooterNote] = useState(
    "Comments, suggestions and contributions are highly encouraged."
  );
  const [isFeatured, setIsFeatured] = useState(false);

  const resetForm = () => {
    setTitle("");
    setEventDate(getDefaultKampalaDateTime());
    setLocation("Mbiine Family Home");
    setCurrency("UGX");
    setDescription("");
    setFooterNote("Comments, suggestions and contributions are highly encouraged.");
    setIsFeatured(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter an event title.");
      return;
    }

    startTransition(async () => {
      const res = await saveFamilyEvent({
        title: title.trim(),
        eventDate,
        location: location.trim() || undefined,
        currency: currency.trim() || "UGX",
        description: description.trim() || undefined,
        footerNote: footerNote.trim() || undefined,
        isFeatured,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      resetForm();
      setIsOpen(false);
      router.refresh();
      if (res.eventId) {
        router.push(`/events/${res.eventId}`);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl bg-mbiine-gold px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        Create Event
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Create Family Event"
        >
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-mbiine-white p-6 shadow-2xl dark:border-white/15 dark:bg-slate-950">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <CalendarPlus className="h-5 w-5 text-mbiine-cyan" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-mbiine-white">
                    Create Family Event
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add a new gathering to the directory, then set its budget categories on the event page.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Easter Family Fellowship 2027"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                    Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                    Location / Venue
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Mbiine Family Home"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                    Currency
                  </label>
                  <input
                    type="text"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                    placeholder="UGX"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="rounded border-slate-300 text-mbiine-cyan focus:ring-mbiine-cyan"
                    />
                    Feature on Dashboard
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Purpose, agenda, or notes for family members..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">
                  Footer Note / Point to Note
                </label>
                <input
                  type="text"
                  value={footerNote}
                  onChange={(e) => setFooterNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-mbiine-cyan px-4 py-2 font-bold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                >
                  {isPending ? "Creating..." : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}