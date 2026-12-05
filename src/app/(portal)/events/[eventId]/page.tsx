import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireApprovedMember } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import {  GatheringWorkspaceClient } from "@/components/events/GatheringWorkspaceClient";
import { ManagedEventDto, WorkspaceEventDto } from "@/types/events";
import { EventExportShareBar } from "@/components/events/EventExportShareBar";

function formatEventDateLabel(date: Date): string {
  return date.toLocaleDateString("en-UG", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Africa/Kampala",
  });
}

function toLocalDateTimeInput(date: Date): string {
  const kampalaMs = date.getTime() + 3 * 60 * 60 * 1000;
  return new Date(kampalaMs).toISOString().slice(0, 16);
}

export default async function SingleEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const actor = await requireApprovedMember();

  const ev = await prisma.event.findUnique({
    where: { id: eventId },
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
        include: {
          user: { include: { member: true } },
        },
        orderBy: { updatedAt: "desc" },
      },
      contributions: {
        include: {
          user: { include: { member: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!ev) {
    notFound();
  }

  const mine = ev.rsvps.find((r) => r.userId === actor.id);

  const singleEventDto: WorkspaceEventDto = {
    id: ev.id,
    title: ev.title,
    dateLabel: formatEventDateLabel(ev.eventDate),
    locationLabel: ev.location ?? "Mbiine Family Home",
    description:
      ev.description ??
      "Mbiine family gathering, meal planning, RSVPs, and budget contributions.",
    footerNote:
      ev.footerNote ??
      "Comments, suggestions and contributions are highly encouraged.",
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
    rsvps: ev.rsvps.map((r) => ({
      id: r.id,
      userId: r.userId,
      memberName: r.user.member?.fullName ?? r.user.email ?? "Family Member",
      status: r.status,
      headcount: r.guestCount,
      note: r.note,
    })),
    contributions: ev.contributions.map((c) => ({
      id: c.id,
      memberName: c.user.member?.fullName ?? c.user.email ?? "Family Member",
      amountUgx: Number(c.amount),
      category: c.note ?? "General",
      method: c.paymentMethod ?? "MOBILE_MONEY",
      referenceNote: c.referenceCode ?? c.note,
      status: c.status,
    })),
    currentUserRsvp: mine
      ? {
          status: mine.status,
          headcount: mine.guestCount,
          note: mine.note ?? "",
        }
      : undefined,
  };

  const singleManagedEvent: ManagedEventDto = {
    id: ev.id,
    title: ev.title,
    description: ev.description,
    footerNote: ev.footerNote,
    eventDateIso: toLocalDateTimeInput(ev.eventDate),
    location: ev.location,
    currency: ev.currency,
    isFeatured: ev.isFeatured,
    categories: singleEventDto.categories,
  };

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-mbiine-cyan hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Events
        </Link>
      </div>
      <EventExportShareBar
        eventId={ev.id}
        eventTitle={ev.title}
      />
      <GatheringWorkspaceClient
        actorRole={actor.role}
        events={[singleEventDto]}
        managedEvents={[singleManagedEvent]}
      />
    </main>
  );
}