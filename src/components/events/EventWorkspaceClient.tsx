"use client";

import React, { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Coins,
  HelpCircle,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { recordEventContribution, saveEventRsvp } from "@/actions/events";

export interface SerializedBudgetItem {
  id: string;
  category: string;
  name: string;
  quantityNote: string | null;
  estimatedAmount: number | null;
  isPriceTbd: boolean;
}

export interface SerializedContribution {
  id: string;
  amount: number;
  currency: string;
  status: "PLEDGED" | "CONFIRMED";
  paymentMethod: string | null;
  referenceCode: string | null;
  note: string | null;
  contributorName: string;
  createdAt: string;
}

interface EventWorkspaceClientProps {
  event: {
    id: string;
    title: string;
    description: string | null;
    eventDate: string;
    location: string | null;
    currency: string;
    targetBudget: number | null;
  };
  initialRsvp: {
    status: "GOING" | "MAYBE" | "NOT_GOING";
    guestCount: number;
    note: string | null;
  } | null;
  attendeeSummary: {
    goingMembers: number;
    totalGuests: number;
  };
  budgetItems: SerializedBudgetItem[];
  contributions: SerializedContribution[];
}

export function EventWorkspaceClient({
  event,
  initialRsvp,
  attendeeSummary,
  budgetItems,
  contributions,
}: EventWorkspaceClientProps) {
  const [rsvpPending, startRsvpTransition] = useTransition();
  const [contribPending, startContribTransition] = useTransition();

  // RSVP state
  const [rsvpStatus, setRsvpStatus] = useState<"GOING" | "MAYBE" | "NOT_GOING">(
    initialRsvp?.status ?? "GOING"
  );
  const [guestCount, setGuestCount] = useState<number>(
    initialRsvp?.guestCount ?? 0
  );
  const [rsvpNote, setRsvpNote] = useState<string>(initialRsvp?.note ?? "");

  // Contribution state
  const [amount, setAmount] = useState<string>("");
  const [contribStatus, setContribStatus] = useState<"PLEDGED" | "CONFIRMED">(
    "PLEDGED"
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("MTN Mobile Money");
  const [referenceCode, setReferenceCode] = useState<string>("");
  const [contribNote, setContribNote] = useState<string>("");

  // Aggregate totals
  const { confirmedTotal, pledgedTotal, targetAmount, progressPercent } =
    useMemo(() => {
      const confirmed = contributions
        .filter((c) => c.status === "CONFIRMED")
        .reduce((sum, c) => sum + c.amount, 0);
      const pledged = contributions
        .filter((c) => c.status === "PLEDGED")
        .reduce((sum, c) => sum + c.amount, 0);
      const target = event.targetBudget ?? 3205000;
      const pct = Math.min(100, Math.round(((confirmed + pledged) / target) * 100));
      return {
        confirmedTotal: confirmed,
        pledgedTotal: pledged,
        targetAmount: target,
        progressPercent: pct,
      };
    }, [contributions, event.targetBudget]);

  // Group budget items by category
  const groupedBudget = useMemo(() => {
    const map = new Map<
      string,
      { items: SerializedBudgetItem[]; subtotal: number; hasTbd: boolean }
    >();

    for (const item of budgetItems) {
      const existing = map.get(item.category) ?? {
        items: [],
        subtotal: 0,
        hasTbd: false,
      };
      existing.items.push(item);
      if (item.estimatedAmount) {
        existing.subtotal += item.estimatedAmount;
      }
      if (item.isPriceTbd) {
        existing.hasTbd = true;
      }
      map.set(item.category, existing);
    }

    return Array.from(map.entries());
  }, [budgetItems]);

  const handleSaveRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    startRsvpTransition(async () => {
      const res = await saveEventRsvp({
        eventId: event.id,
        status: rsvpStatus,
        guestCount,
        note: rsvpNote || undefined,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
    });
  };

  const handleLogContribution = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    startContribTransition(async () => {
      const res = await recordEventContribution({
        eventId: event.id,
        amount: numericAmount,
        status: contribStatus,
        paymentMethod,
        referenceCode: referenceCode || undefined,
        note: contribNote || undefined,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setAmount("");
      setReferenceCode("");
      setContribNote("");
    });
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-cyan-500/25 bg-white p-6 shadow-sm dark:bg-slate-900/90 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Featured Family Gathering
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {event.title}
            </h1>
            {event.description && (
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                {event.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 text-xs font-medium">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200">
              <CalendarDays className="h-4 w-4 text-cyan-500" />
              <span>
                {new Date(event.eventDate).toLocaleDateString("en-UG", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200">
              <Users className="h-4 w-4 text-amber-400" />
              <span>
                {attendeeSummary.goingMembers} Members + {attendeeSummary.totalGuests} Guests
              </span>
            </div>
          </div>
        </div>

        {/* Funding Progress Bar */}
        <div className="mt-6 rounded-xl border border-cyan-500/20 bg-slate-50 p-4 dark:bg-slate-950/70">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Pledged &amp; Confirmed
              </span>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {event.currency} {(confirmedTotal + pledgedTotal).toLocaleString()}{" "}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {event.currency} {targetAmount.toLocaleString()} listed target
                </span>
              </p>
            </div>
            <div className="flex gap-4 text-xs">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Confirmed: {event.currency} {confirmedTotal.toLocaleString()}
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-300">
                Pledged: {event.currency} {pledgedTotal.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-amber-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* RSVP + Contribution Forms */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* RSVP Card */}
        <form
          onSubmit={handleSaveRsvp}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Your Attendance (RSVP)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Let the organizing team know if you are attending and how many family guests you are bringing.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {(
              [
                { value: "GOING", label: "Attending", icon: CheckCircle2 },
                { value: "MAYBE", label: "Maybe", icon: HelpCircle },
                { value: "NOT_GOING", label: "Unable", icon: XCircle },
              ] as const
            ).map(({ value, label, icon: Icon }) => {
              const active = rsvpStatus === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRsvpStatus(value)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    active
                      ? "border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Additional Family Guests
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Arrival / Dietary Note
              </label>
              <input
                type="text"
                value={rsvpNote}
                onChange={(e) => setRsvpNote(e.target.value)}
                placeholder="Optional note..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={rsvpPending}
            className="mt-5 w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            {rsvpPending ? "Saving RSVP..." : "Save Attendance"}
          </button>
        </form>

        {/* Contribution Card */}
        <form
          onSubmit={handleLogContribution}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90"
        >
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Add Contribution ({event.currency})
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Record a pledge or a completed Mobile Money / bank contribution toward the gathering.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Amount ({event.currency}) *
              </label>
              <input
                type="number"
                required
                min={1000}
                step={500}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g., 100000"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={contribStatus}
                onChange={(e) =>
                  setContribStatus(e.target.value as "PLEDGED" | "CONFIRMED")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              >
                <option value="PLEDGED">Pledge (Will pay soon)</option>
                <option value="CONFIRMED">Already Sent / Confirmed</option>
              </select>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              >
                <option value="MTN Mobile Money">MTN Mobile Money</option>
                <option value="Airtel Money">Airtel Money</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Transaction Ref (Optional)
              </label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="e.g., TXN-94821"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-400 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={contribPending}
            className="mt-5 w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            {contribPending ? "Recording..." : "Submit Contribution"}
          </button>
        </form>
      </div>

      {/* Category Budget Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Gathering Budget Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Listed total: {event.currency} {targetAmount.toLocaleString()} (items marked TBD exclude unpriced quotes)
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {groupedBudget.map(([category, group]) => (
            <div
              key={category}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-950/60"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-white/10">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                  {category}
                </h3>
                <span className="text-xs font-bold text-slate-900 dark:text-amber-300">
                  {event.currency} {group.subtotal.toLocaleString()}
                  {group.hasTbd ? " + TBD" : ""}
                </span>
              </div>

              <ul className="mt-2.5 space-y-1.5 text-xs">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <span>
                      {item.name}
                      {item.quantityNote ? ` (${item.quantityNote})` : ""}
                    </span>
                    <span className="shrink-0 font-medium text-slate-900 dark:text-white">
                      {item.isPriceTbd || item.estimatedAmount === null
                        ? "Price TBD"
                        : `${event.currency} ${item.estimatedAmount.toLocaleString()}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}