"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Check, Users, MessageSquare, X } from "lucide-react";
import {
  formatWhatsAppGuestList,
  type GuestListEntry,
} from "@/lib/event-guest-list";

interface WhatsAppGuestListCardProps {
  eventTitle: string;
  dateLabel: string;
  entries: GuestListEntry[];
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    navigator.clipboard?.writeText
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function WhatsAppGuestListCard({
  eventTitle,
  dateLabel,
  entries,
}: WhatsAppGuestListCardProps) {
  const [copied, setCopied] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const formattedText = useMemo(
    () => formatWhatsAppGuestList(eventTitle, dateLabel, entries),
    [eventTitle, dateLabel, entries]
  );

  const goingEntries = useMemo(
    () => entries.filter((e) => !e.status || e.status === "GOING"),
    [entries]
  );

  const estimatedHeadcount = useMemo(
    () =>
      goingEntries.reduce(
        (sum, e) => sum + 1 + Math.max(0, e.guestCount),
        0
      ),
    [goingEntries]
  );

  const handleCopy = async () => {
    const ok = await copyTextSafe(formattedText);
    if (ok) {
      setCopied(true);
      toast.success("WhatsApp guest list copied!");
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Could not copy guest list—check browser permissions.");
    }
  };

  return (
    <>
      <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-white p-5 shadow-sm dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Event Guest List ({goingEntries.length} entries • ~{estimatedHeadcount} people)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <MessageSquare className="h-3.5 w-3.5 text-cyan-500" />
              Preview WhatsApp List
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy WhatsApp List
                </>
              )}
            </button>
          </div>
        </div>

        {goingEntries.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No guests marked as Going yet.
          </p>
        ) : (
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-800 dark:text-slate-200">
            {goingEntries.map((entry) => {
              const note = entry.companionNote?.trim();
              const suffix = note
                ? note.startsWith("+")
                  ? ` ${note}`
                  : ` — ${note}`
                : entry.guestCount > 0
                  ? ` + ${entry.guestCount}`
                  : "";
              return (
                <li key={entry.id}>
                  <span className="font-medium">{entry.displayName}</span>
                  {suffix && (
                    <span className="text-slate-600 dark:text-slate-400">
                      {suffix}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp Guest List Preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-lg space-y-4 rounded-2xl border border-white/15 bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-white/10">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                WhatsApp Guest List Format
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-100 p-3.5 text-xs text-slate-900 dark:bg-slate-950 dark:text-slate-100">
              {formattedText}
            </pre>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-white/15"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy for WhatsApp
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}