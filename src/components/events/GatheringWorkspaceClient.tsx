"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  HandCoins,
  MapPin,
  Maximize2,
  Settings2,
  Sparkles,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { confirmGatheringContribution, logGatheringContribution, upsertGatheringRsvp } from "@/actions/gathering";
import { EventBudgetManager } from "@/components/events/EventBudgetManager";
import { ManagedBudgetItemDto, ManagedEventDto, WorkspaceEventDto } from "@/types/events";

function formatUgx(amount: number): string {
  return `${amount.toLocaleString("en-UG")} UGX`;
}

export function GatheringWorkspaceClient({
    actorRole,
    events,
    managedEvents,
}: {
    actorRole: string;
    events: WorkspaceEventDto[];
    managedEvents: ManagedEventDto[];
}) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const canManage = actorRole === "ADMIN" || actorRole === "ELDER";

    // "FAMILY" keeps the clean member workspace; "EDITOR_TAB" opens the full editor tab;
    // "isEditorModalOpen" opens the editor in a clean modal overlay from anywhere on the page.
    const [activeTab, setActiveTab] = useState<"FAMILY" | "EDITOR_TAB">("FAMILY");
    const [isEditorModalOpen, setIsEditorModalOpen] = useState<boolean>(false);

    const [selectedEventId, setSelectedEventId] = useState<string>(
        events[0]?.id ?? ""
    );

    const activeEvent = useMemo(
        () => events.find((e) => e.id === selectedEventId) ?? events[0] ?? null,
        [events, selectedEventId]
    );

    // Category accordion expand/collapse state
    const [expandedCatIds, setExpandedCatIds] = useState<Record<string, boolean>>({});
    const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

    // RSVP form state synced to selected event
    const [rsvpStatus, setRsvpStatus] = useState<"GOING" | "MAYBE" | "NOT_GOING">(
        activeEvent?.currentUserRsvp?.status ?? "GOING"
    );
    const [headcount, setHeadcount] = useState<number>(
        activeEvent?.currentUserRsvp?.headcount ?? 1
    );
    const [rsvpNote, setRsvpNote] = useState<string>(
        activeEvent?.currentUserRsvp?.note ?? ""
    );

    // Contribution form state
    const [contribAmount, setContribAmount] = useState<string>("");
    const [contribCategory, setContribCategory] = useState<string>(
        activeEvent?.categories[0]?.name ?? "General"
    );
    const [contribMethod, setContribMethod] = useState<
        "MOBILE_MONEY" | "CASH" | "BANK_TRANSFER"
        >("MOBILE_MONEY");
    const [contribRef, setContribRef] = useState<string>("");
    const [confirmingId, setConfirmingId] = useState<string | null>(null);
    const [contribFilter, setContribFilter] = useState<"ALL" | "CONFIRMED">("ALL");

    const handleSelectEvent = (nextId: string) => {
        setSelectedEventId(nextId);
        setCategoryFilter("ALL");
        const found = events.find((e) => e.id === nextId);
        setRsvpStatus(found?.currentUserRsvp?.status ?? "GOING");
        setHeadcount(found?.currentUserRsvp?.headcount ?? 1);
        setRsvpNote(found?.currentUserRsvp?.note ?? "");
        setContribCategory(found?.categories[0]?.name ?? "General");
    };

    const totalBudgetUgx = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.categories.reduce(
        (sum, cat) => sum + cat.allocatedAmount,
        0
    );
    }, [activeEvent]);

    const totalPledgedOrConfirmedUgx = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.contributions.reduce((sum, c) => sum + c.amountUgx, 0);
    }, [activeEvent]);

    const totalConfirmedUgx = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.contributions
        .filter((c) => c.status === "CONFIRMED")
        .reduce((sum, c) => sum + c.amountUgx, 0);
    }, [activeEvent]);

    const goingHeadcount = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.rsvps
        .filter((r) => r.status === "GOING")
        .reduce((sum, r) => sum + r.headcount, 0);
    }, [activeEvent]);

    const visibleCategories = useMemo(() => {
    if (!activeEvent) return [];
    if (categoryFilter === "ALL") return activeEvent.categories;
    return activeEvent.categories.filter((c) => c.id === categoryFilter);
    }, [activeEvent, categoryFilter]);

    const visibleContributions = useMemo(() => {
    if (!activeEvent) return [];
    if (contribFilter === "CONFIRMED") {
        return activeEvent.contributions.filter((c) => c.status === "CONFIRMED");
    }
    return activeEvent.contributions;
    }, [activeEvent, contribFilter]);

    const toggleAllCategories = (open: boolean) => {
    if (!activeEvent) return;
    const next: Record<string, boolean> = {};
    for (const cat of activeEvent.categories) {
        next[cat.id] = open;
    }
    setExpandedCatIds(next);
    };

    const handleSaveRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;

    startTransition(async () => {
        const res = await upsertGatheringRsvp({
        eventId: activeEvent.id,
        status: rsvpStatus,
        headcount,
        note: rsvpNote,
        });

        if (!res.ok) {
        toast.error(res.error);
        return;
        }

        toast.success(res.message);
        router.refresh();
    });
    };

    const handleLogContribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;

    const numericAmount = Number(contribAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        toast.error("Enter a valid contribution amount in UGX.");
        return;
    }

    startTransition(async () => {
        const res = await logGatheringContribution({
        eventId: activeEvent.id,
        amount: Math.round(numericAmount),
        category: contribCategory || "General",
        method: contribMethod,
        referenceNote: contribRef,
        });

        if (!res.ok) {
        toast.error(res.error);
        return;
        }

        setContribAmount("");
        setContribRef("");
        toast.success(res.message);
        router.refresh();
    });
    };

    const handleConfirmContribution = (contributionId: string) => {
        setConfirmingId(contributionId);
        startTransition(async () => {
            const res = await confirmGatheringContribution(contributionId);
            setConfirmingId(null);

            if (!res.ok) {
            toast.error(res.error);
            return;
            }

            toast.success(res.message);
            router.refresh();
        });
    };

    const toSafeNumber = (val: unknown): number => {
        if (typeof val === "bigint") return Number(val);
        const num = Number(val ?? 0);
        return Number.isFinite(num) ? num : 0;
    };

    const copyTextWithFallback = async (text: string): Promise<boolean> => {
        if (
            typeof window !== "undefined" &&
            window.isSecureContext &&
            navigator.clipboard?.writeText
        ) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch {
                // Fall through to textarea copy fallback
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

            const copied = document.execCommand("copy");
            document.body.removeChild(textarea);
            return copied;
        } catch {
            return false;
        }
    };

    const handleCopyWhatsAppSummary = async () => {
        if (!activeEvent) return;

        try {
            const categoryLines = (activeEvent.categories ?? [])
            .map(
                (cat) =>
                `• ${cat.name}: ${formatUgx(toSafeNumber(cat.allocatedAmount))}`
            )
            .join("\n");

            const summary = [
                `*${String(activeEvent.title ?? "EVENT").toUpperCase()} — TENTATIVE BUDGET*`,
                `📅 Date: ${activeEvent.dateLabel ?? "TBD"}`,
                `📍 Venue: ${activeEvent.locationLabel ?? "TBD"}`,
                `👥 Confirmed Attendees (RSVP Going): ${toSafeNumber(goingHeadcount)}`,
                ``,
                `*Budget Breakdown:*`,
                categoryLines || "• No categories added yet",
                ``,
                `💰 *TOTAL BUDGET:* ${formatUgx(toSafeNumber(totalBudgetUgx))}`,
                `✅ *Confirmed Contributions:* ${formatUgx(toSafeNumber(totalConfirmedUgx))}`,
                `📝 *Total Pledged + Confirmed:* ${formatUgx(toSafeNumber(totalPledgedOrConfirmedUgx))}`,
                ...(activeEvent.footerNote ? [``, `_${activeEvent.footerNote}_`] : []),
            ].join("\n");

            const copied = await copyTextWithFallback(summary);
            if (copied) {
                toast.success("WhatsApp budget summary copied to clipboard!");
            } else {
                toast.error("Could not copy summary—check browser clipboard permissions.");
            }
        } catch (err) {
            console.error("Failed to build or copy WhatsApp summary:", err);
            toast.error("Could not copy summary—check browser clipboard permissions.");
        }
    };

    return (
        <div className="space-y-6">
            {/* Top Bar: Event Switcher + Tab Toggle & Modal Editor Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-mbiine-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-2">
                {events.map((ev) => (
                    <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                        handleSelectEvent(ev.id);
                        setActiveTab("FAMILY");
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        activeTab === "FAMILY" && activeEvent?.id === ev.id
                        ? "bg-mbiine-cyan text-slate-950"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                    >
                    {ev.title}
                    </button>
                ))}
                </div>

                {canManage && (
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-slate-950">
                    <button
                        type="button"
                        onClick={() => setActiveTab("FAMILY")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === "FAMILY"
                            ? "bg-mbiine-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-mbiine-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                    >
                        Overview
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("EDITOR_TAB")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === "EDITOR_TAB"
                            ? "bg-mbiine-gold text-slate-950 shadow-xs"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                    >
                        <Settings2 className="h-3.5 w-3.5" />
                        Editor Tab
                    </button>
                    </div>

                    <button
                    type="button"
                    onClick={() => setIsEditorModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-mbiine-cyan px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90"
                    >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Open Editor Modal
                    </button>
                </div>
                )}
            </div>

            {/* Dedicated Editor Tab (when selected) */}
            {activeTab === "EDITOR_TAB" && canManage ? (
                <EventBudgetManager
                events={managedEvents}
                initialSelectedEventId={activeEvent?.id}
                />
            ) : !activeEvent ? (
                <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-6 text-sm text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
                No family events have been published yet.
                </div>
            ) : (
                <>
                {/* Clean Event Summary Header */}
                <section className="rounded-2xl border border-mbiine-cyan/30 bg-mbiine-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-mbiine-cyan/15 px-3 py-1 text-[11px] font-semibold text-cyan-800 dark:text-mbiine-cyan">
                        <Sparkles className="h-3.5 w-3.5" />
                        Mbiine Family Gathering
                        </div>
                        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-mbiine-white">
                        {activeEvent.title}
                        </h1>
                        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                        {activeEvent.description}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-4 w-4 text-mbiine-cyan" />
                            {activeEvent.dateLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-mbiine-gold" />
                            {activeEvent.locationLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-mbiine-cyan" />
                            {goingHeadcount} Attending
                        </span>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <div className="rounded-2xl border border-mbiine-gold/50 bg-mbiine-gold/15 px-4 py-3 text-right">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-mbiine-gold">
                            Tentative Budget Total
                        </span>
                        <span className="text-xl font-extrabold text-slate-900 dark:text-mbiine-white">
                            {formatUgx(totalBudgetUgx)}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-300">
                            Confirmed: {formatUgx(totalConfirmedUgx)} • Pledged:{" "}
                            {formatUgx(totalPledgedOrConfirmedUgx)}
                        </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopyWhatsAppSummary}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-mbiine-cyan dark:border-white/15 dark:bg-slate-950 dark:text-slate-200"
                        >
                            <Copy className="h-3.5 w-3.5 text-mbiine-cyan" />
                            Copy WhatsApp Summary
                        </button>

                        {canManage && (
                            <button
                            type="button"
                            onClick={() => setIsEditorModalOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-mbiine-gold/60 bg-mbiine-gold/15 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-mbiine-gold/25 dark:text-mbiine-gold"
                            >
                            <Settings2 className="h-3.5 w-3.5" />
                            Edit Budget
                            </button>
                        )}
                        </div>
                    </div>
                    </div>
                </section>

                {/* Main Grid: Category Budget Hierarchy (Left) + RSVP & Contributions (Right) */}
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left 7 Columns: Budget Categories & Sub-Items */}
                    <section className="space-y-4 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-mbiine-white px-4 py-3 dark:border-white/10 dark:bg-slate-900">
                        <div className="flex items-center gap-2">
                        <Utensils className="h-4 w-4 text-mbiine-cyan" />
                        <h2 className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
                            Tentative Budget Categories ({activeEvent.categories.length})
                        </h2>
                        </div>

                        <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => toggleAllCategories(true)}
                            className="rounded-lg px-2 py-1 text-[11px] font-medium text-mbiine-cyan hover:bg-mbiine-cyan/10"
                        >
                            Expand all
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleAllCategories(false)}
                            className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
                        >
                            Collapse all
                        </button>
                        </div>
                    </div>

                    {/* Category Filter Chips */}
                    <div className="flex flex-wrap gap-1.5">
                        <button
                        type="button"
                        onClick={() => setCategoryFilter("ALL")}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            categoryFilter === "ALL"
                            ? "bg-mbiine-cyan text-slate-950"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                        >
                        All Categories ({activeEvent.categories.length})
                        </button>
                        {activeEvent.categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCategoryFilter(cat.id)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            categoryFilter === cat.id
                                ? "bg-mbiine-cyan text-slate-950"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                        >
                            {cat.name}
                        </button>
                        ))}
                    </div>

                    {/* Category Cards */}
                    <div className="space-y-3">
                        {visibleCategories.map((cat) => {
                        const isOpen = expandedCatIds[cat.id] ?? false;
                        return (
                            <div
                            key={cat.id}
                            className="overflow-hidden rounded-2xl border border-slate-200 bg-mbiine-white shadow-xs dark:border-white/10 dark:bg-slate-900"
                            >
                            <button
                                type="button"
                                onClick={() =>
                                setExpandedCatIds((prev) => ({
                                    ...prev,
                                    [cat.id]: !isOpen,
                                }))
                                }
                                className="flex w-full items-center justify-between gap-3 bg-slate-50/90 px-4 py-3.5 text-left transition hover:bg-slate-100/80 dark:bg-slate-950/60 dark:hover:bg-slate-950"
                            >
                                <div className="flex items-center gap-2.5">
                                {isOpen ? (
                                    <ChevronDown className="h-4 w-4 shrink-0 text-mbiine-cyan" />
                                ) : (
                                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                                )}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
                                    {cat.name}
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {cat.items.length}{" "}
                                    {cat.items.length === 1 ? "sub-item" : "sub-items"}
                                    {cat.notes ? ` • ${cat.notes}` : ""}
                                    </p>
                                </div>
                                </div>

                                <span className="shrink-0 rounded-xl bg-mbiine-gold/20 px-3 py-1 text-xs font-extrabold text-amber-900 dark:text-mbiine-gold">
                                    {formatUgx(cat.allocatedAmount)}
                                </span>
                            </button>

                                {isOpen && (
                                    <div className="divide-y divide-slate-100 px-4 py-2 dark:divide-white/5">
                                        {cat.items.length === 0 ? (
                                            <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
                                            No individual sub-items listed yet.
                                            </p>
                                        ) : (
                                            cat.items.map((item: ManagedBudgetItemDto) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between gap-2 py-2 text-xs"
                                            >
                                                <div>
                                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                                        {item.name}
                                                    </span>
                                                    {item.quantityNote && (
                                                        <span className="ml-2 text-slate-500 dark:text-slate-400">
                                                        ({item.quantityNote})
                                                        </span>
                                                    )}
                                                </div>

                                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                    {item.isBundledInCategory ? (
                                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                                            Included in category
                                                        </span>
                                                    ) : item.isPriceTbd ? (
                                                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-mbiine-gold">
                                                            TBD
                                                        </span>
                                                    ) : (
                                                        formatUgx(item.estimatedAmount)
                                                    )}
                                                </span>
                                            </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                        })}
                    </div>

                        {/* Poster Point to Note Banner */}
                        <div className="rounded-2xl border border-mbiine-cyan/40 bg-mbiine-cyan/10 px-4 py-3 text-center text-xs font-medium text-slate-800 dark:text-slate-200">
                            <span className="font-bold text-cyan-800 dark:text-mbiine-cyan">
                                Point to note:{" "}
                            </span>
                            {activeEvent.footerNote}
                        </div>
                    </section>

                    {/* Right 5 Columns: RSVP + Contributions */}
                    <aside className="space-y-6 lg:col-span-5">
                    {/* RSVP Card */}
                    <form
                        onSubmit={handleSaveRsvp}
                        className="rounded-2xl border border-slate-200 bg-mbiine-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900"
                    >
                        <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-mbiine-cyan" />
                        <h2 className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
                            Your RSVP
                        </h2>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                        {(["GOING", "MAYBE", "NOT_GOING"] as const).map((status) => (
                            <button
                            key={status}
                            type="button"
                            onClick={() => setRsvpStatus(status)}
                            className={`rounded-xl py-2 text-xs font-semibold transition ${
                                rsvpStatus === status
                                ? "bg-mbiine-cyan text-slate-950"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                            >
                            {status.replace("_", " ")}
                            </button>
                        ))}
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                        <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            Headcount
                            </label>
                            <input
                            type="number"
                            min={1}
                            max={50}
                            value={headcount}
                            onChange={(e) => setHeadcount(Number(e.target.value) || 1)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            Note (optional)
                            </label>
                            <input
                            type="text"
                            value={rsvpNote}
                            onChange={(e) => setRsvpNote(e.target.value)}
                            placeholder="e.g. Arriving with 2 kids"
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            />
                        </div>
                        </div>

                        <button
                        type="submit"
                        disabled={isPending}
                        className="mt-4 w-full rounded-xl bg-mbiine-cyan py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                        >
                        Save RSVP
                        </button>
                    </form>

                    {/* Contributions Card */}
                    <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <HandCoins className="h-4 w-4 text-mbiine-gold" />
                            <h2 className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
                            Log a Contribution
                            </h2>
                        </div>
                        </div>

                        <form onSubmit={handleLogContribution} className="mt-3 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                Amount (UGX)
                            </label>
                            <input
                                type="number"
                                min={1000}
                                step={1000}
                                required
                                value={contribAmount}
                                onChange={(e) => setContribAmount(e.target.value)}
                                placeholder="e.g. 100000"
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            />
                            </div>
                            <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                Category
                            </label>
                            <select
                                value={contribCategory}
                                onChange={(e) => setContribCategory(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            >
                                <option value="General">General Pool</option>
                                {activeEvent.categories.map((cat) => (
                                <option key={cat.id} value={cat.name}>
                                    {cat.name}
                                </option>
                                ))}
                            </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                Method
                            </label>
                            <select
                                value={contribMethod}
                                onChange={(e) =>
                                setContribMethod(
                                    e.target.value as "MOBILE_MONEY" | "CASH" | "BANK_TRANSFER"
                                )
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            >
                                <option value="MOBILE_MONEY">Mobile Money</option>
                                <option value="CASH">Cash</option>
                                <option value="BANK_TRANSFER">Bank Transfer</option>
                            </select>
                            </div>
                            <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                Reference / Note
                            </label>
                            <input
                                type="text"
                                value={contribRef}
                                onChange={(e) => setContribRef(e.target.value)}
                                placeholder="Tx ID or note"
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                            />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="w-full rounded-xl bg-mbiine-gold py-2 text-xs font-bold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                        >
                            Record Contribution Pledge
                        </button>
                        </form>

                        {/* Contribution List & Filter */}
                        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/10">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Contributions ({visibleContributions.length})
                            </p>
                            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] dark:bg-slate-800">
                            <button
                                type="button"
                                onClick={() => setContribFilter("ALL")}
                                className={`rounded-md px-2 py-0.5 font-medium ${
                                contribFilter === "ALL"
                                    ? "bg-mbiine-white text-slate-900 dark:bg-slate-700 dark:text-white"
                                    : "text-slate-500"
                                }`}
                            >
                                All
                            </button>
                            <button
                                type="button"
                                onClick={() => setContribFilter("CONFIRMED")}
                                className={`rounded-md px-2 py-0.5 font-medium ${
                                contribFilter === "CONFIRMED"
                                    ? "bg-mbiine-white text-slate-900 dark:bg-slate-700 dark:text-white"
                                    : "text-slate-500"
                                }`}
                            >
                                Confirmed
                            </button>
                            </div>
                        </div>

                        <ul className="mt-2.5 space-y-2 text-xs">
                            {visibleContributions.length === 0 ? (
                            <li className="rounded-lg bg-slate-50 px-3 py-2 text-slate-500 dark:bg-slate-950/60">
                                No contributions in this view yet.
                            </li>
                            ) : (
                            visibleContributions.map((c) => {
                                const isConfirming = isPending && confirmingId === c.id;
                                return (
                                <li
                                    key={c.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-950/60"
                                >
                                    <div>
                                    <span className="font-semibold text-slate-900 dark:text-mbiine-white">
                                        {c.memberName}
                                    </span>
                                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                        {c.category} • {c.method.replace("_", " ")}
                                    </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        c.status === "CONFIRMED"
                                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                            : "bg-mbiine-gold/20 text-amber-800 dark:text-mbiine-gold"
                                        }`}
                                    >
                                        {c.status}
                                    </span>

                                    <span className="font-bold text-mbiine-cyan">
                                        {formatUgx(c.amountUgx)}
                                    </span>

                                    {canManage && c.status === "PLEDGED" && (
                                        <button
                                        type="button"
                                        disabled={isConfirming}
                                        onClick={() => handleConfirmContribution(c.id)}
                                        className="rounded-md bg-mbiine-cyan px-2 py-1 text-[11px] font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                                        >
                                        {isConfirming ? "..." : "Confirm"}
                                        </button>
                                    )}
                                    </div>
                                </li>
                                );
                            })
                            )}
                        </ul>
                        </div>
                    </div>
                    </aside>
                </div>
                </>
            )}

            {/* Modal Overlay for Event & Budget Editor */}
            {canManage && isEditorModalOpen && (
                <div
                className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-xs sm:p-6"
                role="dialog"
                aria-modal="true"
                aria-label="Event and Budget Editor"
                >
                <div className="relative my-6 w-full max-w-5xl rounded-3xl border border-slate-200 bg-mbiine-white p-5 shadow-2xl dark:border-white/15 dark:bg-slate-950 sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
                    <div>
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-mbiine-white">
                        Event & Budget Editor
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                        Create or edit family events, category budgets, and sub-items without cluttering the main page.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsEditorModalOpen(false)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                        <X className="h-4 w-4" />
                        Close
                    </button>
                    </div>

                    <EventBudgetManager
                    events={managedEvents}
                    initialSelectedEventId={activeEvent?.id}
                    />
                </div>
                </div>
            )}
        </div>
    );
}