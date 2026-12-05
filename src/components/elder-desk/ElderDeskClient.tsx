"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { approvePendingMember } from "@/actions/approvals";
import {
  PendingJoinItem,
  rejectPendingMember,
} from "@/actions/elder-desk";

interface LatestDeliveryBanner {
  userId: string;
  memberName: string;
  channel: "EMAIL" | "WHATSAPP";
  deliveredAutomatically: boolean;
  whatsappUrl?: string;
  temporaryPassword: string;
}

interface ElderDeskClientProps {
  actorRole: "ADMIN" | "ELDER";
  initialRequests: PendingJoinItem[];
  approvedCount: number;
}

export function ElderDeskClient({
  actorRole,
  initialRequests,
  approvedCount,
}: ElderDeskClientProps) {
  const [requests, setRequests] = useState<PendingJoinItem[]>(initialRequests);
  const [liveApprovedCount, setLiveApprovedCount] = useState(approvedCount);
  const [latestDelivery, setLatestDelivery] =
    useState<LatestDeliveryBanner | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<
    Record<string, "ADMIN" | "ELDER" | "MEMBER">
  >(() =>
    Object.fromEntries(initialRequests.map((r) => [r.id, r.role]))
  );
  const [selectedChannels, setSelectedChannels] = useState<
    Record<string, "EMAIL" | "WHATSAPP">
  >(() =>
    Object.fromEntries(
      initialRequests.map((r) => [r.id, r.preferredChannel])
    )
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [processedIds, setProcessedIds] = useState<Set<string>>(() => new Set());
  const [isPending, startTransition] = useTransition();

  const handleCopyPassword = async (pwd: string) => {
    try {
      await navigator.clipboard.writeText(pwd);
      toast.success("Temporary password copied to clipboard");
    } catch {
      toast.error("Could not copy automatically—copy the password shown");
    }
  };

  const handleApprove = (item: PendingJoinItem) => {
    if (processedIds.has(item.id) || busyId === item.id) return;

    const roleToAssign = selectedRoles[item.id] ?? "MEMBER";
    const channelToUse = selectedChannels[item.id] ?? item.preferredChannel;

    setBusyId(item.id);
    startTransition(async () => {
      const res = await approvePendingMember({
        userId: item.id,
        role: roleToAssign,
        channel: channelToUse,
      });

      setBusyId(null);

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      setProcessedIds((prev) => new Set(prev).add(item.id));
      toast.success(res.message);
      if (res.delivery) {
        setLatestDelivery(res.delivery);
      }
      setRequests((prev) => prev.filter((r) => r.id !== item.id));
      setLiveApprovedCount((c) => c + 1);
    });
  };

  const handleDecline = (item: PendingJoinItem) => {
    if (processedIds.has(item.id) || busyId === item.id) return;

    setBusyId(item.id);
    startTransition(async () => {
      const res = await rejectPendingMember({ userId: item.id });
      setBusyId(null);

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      setProcessedIds((prev) => new Set(prev).add(item.id));
      toast.info(res.message);
      setRequests((prev) => prev.filter((r) => r.id !== item.id));
    });
  };

  return (
    <div className="space-y-6">
      {/* One-Click Dispatch Banner After Approval */}
      {latestDelivery && (
        <div className="rounded-2xl border border-mbiine-gold/50 bg-mbiine-gold/10 p-4 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1 text-xs">
              <p className="font-bold text-slate-900 dark:text-mbiine-white">
                Approved {latestDelivery.memberName} ({latestDelivery.channel})
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {latestDelivery.deliveredAutomatically
                  ? "Private credentials were sent automatically via Resend email."
                  : "Temporary password: "}
                {!latestDelivery.deliveredAutomatically && (
                  <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono font-semibold text-slate-900 dark:bg-slate-800 dark:text-mbiine-gold">
                    {latestDelivery.temporaryPassword}
                  </code>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {latestDelivery.whatsappUrl && (
                <a
                  href={latestDelivery.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-mbiine-cyan px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Open WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

              {!latestDelivery.deliveredAutomatically && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopyPassword(latestDelivery.temporaryPassword)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-mbiine-gold/50 bg-mbiine-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-mbiine-gold/20 dark:bg-slate-950 dark:text-mbiine-white"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Password
                </button>
              )}

              <button
                type="button"
                onClick={() => setLatestDelivery(null)}
                aria-label="Dismiss delivery banner"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-mbiine-gold/35 bg-mbiine-white p-5 shadow-sm dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-mbiine-gold">
            Pending Verification
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-mbiine-white">
            {requests.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Waiting for Elder or Admin family confirmation
          </p>
        </div>

        <div className="rounded-2xl border border-mbiine-cyan/35 bg-mbiine-white p-5 shadow-sm dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-mbiine-cyan">
            Approved Members
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-mbiine-white">
            {liveApprovedCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Active accounts with private sign-in credentials
          </p>
        </div>
      </div>

      {/* Pending Queue */}
      {requests.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-slate-900/90">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
          <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-mbiine-white">
            All Join Requests Reviewed
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            There are no pending family access requests right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((item) => {
            const isRowBusy = isPending && busyId === item.id;
            const currentRole = selectedRoles[item.id] ?? item.role;
            const currentChannel =
              selectedChannels[item.id] ?? item.preferredChannel;

            const missingChannelContact =
              (currentChannel === "EMAIL" && !item.email) ||
              (currentChannel === "WHATSAPP" && !item.phoneWhatsapp);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-mbiine-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-mbiine-white">
                        {item.member?.fullName ?? "Unnamed Applicant"}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-mbiine-gold/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-mbiine-gold">
                        <ShieldCheck className="h-3.5 w-3.5" /> Pending Check
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                      {item.phoneWhatsapp && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5 text-mbiine-cyan" />
                          {item.phoneWhatsapp}
                        </span>
                      )}
                      {item.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-mbiine-gold" />
                          {item.email}
                        </span>
                      )}
                    </div>

                    {item.member?.bio && (
                      <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-300">
                        {item.member.bio}
                      </p>
                    )}

                    {missingChannelContact && (
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        No {currentChannel.toLowerCase()} contact on file—you can still approve and copy the temporary password manually.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
                    <select
                      aria-label={`Assign role for ${item.member?.fullName ?? "user"}`}
                      value={currentRole}
                      onChange={(e) =>
                        setSelectedRoles((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as
                            | "ADMIN"
                            | "ELDER"
                            | "MEMBER",
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
                    >
                      <option value="MEMBER">Role: Member</option>
                      <option value="ELDER">Role: Elder</option>
                      {actorRole === "ADMIN" && (
                        <option value="ADMIN">Role: Admin</option>
                      )}
                    </select>

                    <select
                      aria-label="Private delivery channel"
                      value={currentChannel}
                      onChange={(e) =>
                        setSelectedChannels((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as "EMAIL" | "WHATSAPP",
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
                    >
                      <option value="WHATSAPP">Send via WhatsApp</option>
                      <option value="EMAIL">Send via Email</option>
                    </select>

                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => handleApprove(item)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-mbiine-cyan px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
                    >
                      <UserCheck className="h-4 w-4" />
                      {isRowBusy ? "Sending..." : "Approve & Send"}
                    </button>

                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => handleDecline(item)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}