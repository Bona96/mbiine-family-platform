"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

export interface EventGuestRegistrationPayload {
  guestName: string;
  phoneWhatsapp?: string;
  status: "GOING" | "MAYBE" | "NOT_GOING";
  guestCount: number;
  companionNote?: string;
}

interface EventGuestRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  onRegisterGuest: (
    eventId: string,
    payload: EventGuestRegistrationPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onSuccess?: () => void;
}

export function EventGuestRegistrationForm({
  eventId,
  eventTitle,
  onRegisterGuest,
  onSuccess,
}: EventGuestRegistrationFormProps) {
  const [guestName, setGuestName] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [status, setStatus] = useState<"GOING" | "MAYBE" | "NOT_GOING">("GOING");
  const [guestCount, setGuestCount] = useState<string>("0");
  const [companionNote, setCompanionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = guestName.trim();
    if (!trimmedName) {
      toast.error("Please enter the guest or family member name.");
      return;
    }

    const parsedCount = Math.max(0, Math.floor(Number(guestCount) || 0));
    setSubmitting(true);

    try {
      const res = await onRegisterGuest(eventId, {
        guestName: trimmedName,
        phoneWhatsapp: phoneWhatsapp.trim() || undefined,
        status,
        guestCount: parsedCount,
        companionNote: companionNote.trim() || undefined,
      });

      if (!res.ok) {
        toast.error(res.error || "Could not register guest.");
        return;
      }

      toast.success(`${trimmedName} registered for ${eventTitle}.`);
      setGuestName("");
      setPhoneWhatsapp("");
      setGuestCount("0");
      setCompanionNote("");
      setStatus("GOING");
      onSuccess?.();
    } catch {
      toast.error("Unexpected error while registering guest.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-cyan-500/30 bg-white p-5 shadow-sm dark:bg-slate-900/90"
    >
      <div className="flex items-center gap-2">
        <UserPlus className="h-4 w-4 text-cyan-500" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Register for {eventTitle}
        </h3>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="e.g., Kabeere Peter"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            WhatsApp Number (Optional)
          </label>
          <input
            type="tel"
            value={phoneWhatsapp}
            onChange={(e) => setPhoneWhatsapp(e.target.value)}
            placeholder="+2567..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Attendance Status
          </label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "GOING" | "MAYBE" | "NOT_GOING")
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          >
            <option value="GOING">Going</option>
            <option value="MAYBE">Maybe</option>
            <option value="NOT_GOING">Not Going</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Extra Accompanying People
          </label>
          <input
            type="number"
            min={0}
            value={guestCount}
            onChange={(e) => setGuestCount(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
          Companion / Household Note (for WhatsApp Guest List)
        </label>
        <input
          type="text"
          value={companionNote}
          onChange={(e) => setCompanionNote(e.target.value)}
          placeholder='e.g., "+ wife + 3 children" or "+ 4 other members"'
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Register Guest"}
      </button>
    </form>
  );
}