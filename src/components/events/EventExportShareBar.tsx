"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileSpreadsheet, FileText, Link2, Check } from "lucide-react";

interface EventExportShareBarProps {
  eventId: string;
  eventTitle: string;
}

async function copyLinkWithFallback(text: string): Promise<boolean> {
  if (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    navigator.clipboard?.writeText
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function EventExportShareBar({
  eventId,
  eventTitle,
}: EventExportShareBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyPublicShareLink = async () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL ?? "";
    const shareUrl = `${origin.replace(/\/$/, "")}/share/events/${eventId}`;

    const ok = await copyLinkWithFallback(shareUrl);
    if (ok) {
      setCopied(true);
      toast.success("Public budget share link copied!");
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Could not copy share link—check browser permissions.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <a
        href={`/api/events/${eventId}/export/pdf`}
        download
        aria-label={`Download PDF budget for ${eventTitle}`}
        className="inline-flex items-center gap-1.5 rounded-xl bg-mbiine-cyan px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90"
      >
        <FileText className="h-3.5 w-3.5" />
        Download PDF
      </a>

      <a
        href={`/api/events/${eventId}/export/xlsx`}
        download
        aria-label={`Download Excel budget for ${eventTitle}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-mbiine-gold/50 bg-mbiine-gold/10 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-mbiine-gold/20 dark:text-mbiine-gold"
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        Download Excel
      </a>

      <button
        type="button"
        onClick={handleCopyPublicShareLink}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-mbiine-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-100 dark:border-white/15 dark:bg-slate-900 dark:text-mbiine-white dark:hover:bg-slate-800"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-500" />
            Copied Share Link
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-mbiine-cyan" />
            Copy Public Share Link
          </>
        )}
      </button>
    </div>
  );
}