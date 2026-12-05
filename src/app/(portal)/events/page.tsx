import React from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Users, Wallet, ArrowRight } from "lucide-react";
import { requireApprovedMember } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { ManagedEventDto } from "@/types/events";
import { CreateEventModal } from "@/components/events/CreateEventModal";

function formatEventDate(date: Date): string {
  return date.toLocaleDateString("en-UG", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Africa/Kampala",
  });
}

function toLocalDateTimeInput(date: Date): string {
  const kampalaMs = date.getTime() + 3 * 60 * 60 * 1000;
  return new Date(kampalaMs).toISOString().slice(0, 16);
}

export default async function AllEventsPage() {
  const actor = await requireApprovedMember();
  const canManage = actor.role === "ADMIN" || actor.role === "ELDER";
  const now = new Date();

  const events = await prisma.event.findMany({
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
    include: {
      budgetCategories: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          items: {
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          },
        },
      },
      rsvps: {
        select: {
          status: true,
          guestCount: true,
        },
      },
      contributions: {
        select: {
          amount: true,
          status: true,
        },
      },
    },
  });

  const upcomingEvents = events.filter((e) => e.eventDate >= now);
  const pastEvents = events.filter((e) => e.eventDate < now);

  const _managedEvents: ManagedEventDto[] = events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    description: ev.description,
    footerNote: ev.footerNote,
    eventDateIso: toLocalDateTimeInput(ev.eventDate),
    location: ev.location,
    currency: ev.currency,
    isFeatured: ev.isFeatured,
    categories: ev.budgetCategories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      allocatedAmount: Number(cat.allocatedAmount),
      sortOrder: cat.sortOrder,
      notes: cat.notes,
      items: cat.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantityNote: item.quantityNote,
        estimatedAmount: Number(item.estimatedAmount ?? 0),
        isBundledInCategory: item.isBundledInCategory,
        isPriceTbd: item.isPriceTbd,
        sortOrder: item.sortOrder,
      })),
    })),
  }));
  
  

  const renderEventCard = (ev: (typeof events)[number], isPast: boolean) => {
    const budgetTotal = ev.budgetCategories.reduce(
      (sum, cat) => sum + Number(cat.allocatedAmount),
      0
    );
    const confirmedTotal = ev.contributions
      .filter((c) => c.status === "CONFIRMED")
      .reduce((sum, c) => sum + Number(c.amount), 0);
    const goingCount = ev.rsvps
      .filter((r) => r.status === "GOING")
      .reduce((sum, r) => sum + r.guestCount, 0);

    return (
      <Link
        key={ev.id}
        href={`/events/${ev.id}`}
        className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-mbiine-white p-5 shadow-xs transition hover:border-mbiine-cyan dark:border-white/10 dark:bg-slate-900"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isPast
                  ? "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  : "bg-mbiine-cyan/15 text-cyan-800 dark:text-mbiine-cyan"
              }`}
            >
              {isPast ? "Past Event" : "Upcoming"}
            </span>
            {ev.isFeatured && (
              <span className="rounded-full bg-mbiine-gold/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-mbiine-gold">
                Featured
              </span>
            )}
          </div>

          <h2 className="mt-3 text-base font-extrabold text-slate-900 group-hover:text-mbiine-cyan dark:text-mbiine-white">
            {ev.title}
          </h2>
          {ev.description && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
              {ev.description}
            </p>
          )}

          <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-mbiine-cyan" />
              <span>{formatEventDate(ev.eventDate)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-mbiine-gold" />
              <span>{ev.location ?? "Mbiine Family Home"}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-white/10">
          <div>
            <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-mbiine-white">
              <Wallet className="h-3.5 w-3.5 text-mbiine-gold" />
              {budgetTotal.toLocaleString("en-UG")} {ev.currency}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              Confirmed: {confirmedTotal.toLocaleString("en-UG")} {ev.currency} •{" "}
              <Users className="inline h-3 w-3" /> {goingCount} going
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-semibold text-mbiine-cyan">
            Open Event
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    );
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-mbiine-white">
            Mbiine Family Events
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            All past and upcoming family gatherings.
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Select any event to view its full budget, sub-items, RSVPs, and contributions.
          </p>
        </div>
        {canManage && (
          <>
            <CreateEventModal />
            {/* <Link
              href={events[0] ? `/events/${events[0].id}` : "/dashboard"}
              className="rounded-xl bg-mbiine-gold px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
            >
              Manage Events & Budgets
            </Link> */}
          </>
        )}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Upcoming Events ({upcomingEvents.length})
        </h2>
        {upcomingEvents.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-mbiine-white p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-900">
            No upcoming events scheduled yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((ev) => renderEventCard(ev, false))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Past Events ({pastEvents.length})
        </h2>
        {pastEvents.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-mbiine-white p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-900">
            No past events recorded yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pastEvents.map((ev) => renderEventCard(ev, true))}
          </div>
        )}
      </section>
      
    </main>
  );
}