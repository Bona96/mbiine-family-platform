import { prisma } from "@/lib/prisma";

function bigIntToNumber(val: bigint | number | null | undefined): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "bigint") return Number(val);
  return Number.isFinite(Number(val)) ? Number(val) : 0;
}

function parseRsvpNote(
  note: string | null,
  fallbackName: string
): { guestName: string; companionNote: string } {
  if (!note) {
    return { guestName: fallbackName, companionNote: "" };
  }
  try {
    const parsed = JSON.parse(note) as {
      guestName?: string;
      companionNote?: string;
    };
    if (parsed && typeof parsed === "object" && "guestName" in parsed) {
      return {
        guestName: parsed.guestName?.trim() || fallbackName,
        companionNote: parsed.companionNote?.trim() || "",
      };
    }
  } catch {
    // Plain text fallback
  }
  return { guestName: fallbackName, companionNote: note.trim() };
}

export async function getEventExportPayload(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      budgetCategories: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          items: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          },
        },
      },
      rsvps: {
        orderBy: { updatedAt: "asc" },
        include: {
          user: {
            select: {
              phoneWhatsapp: true,
              email: true,
              member: {
                select: {
                  fullName: true,
                  nickname: true,
                },
              },
            },
          },
        },
      },
      contributions: {
        orderBy: { createdAt: "asc" },
        include: {
          user: {
            select: {
              phoneWhatsapp: true,
              member: {
                select: {
                  fullName: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!event) return null;

  const categories = event.budgetCategories.map((cat) => {
    const itemizedSum = cat.items.reduce(
      (sum, item) =>
        item.isBundledInCategory || item.isPriceTbd
          ? sum
          : sum + bigIntToNumber(item.estimatedAmount),
      0
    );
    const allocatedNum = bigIntToNumber(cat.allocatedAmount);
    const allocatedAmount = allocatedNum > 0 ? allocatedNum : itemizedSum;

    return {
      id: cat.id,
      sortOrder: cat.sortOrder,
      name: cat.name,
      notes: cat.notes ?? "",
      allocatedAmount,
      itemizedSum,
      items: cat.items.map((it) => ({
        id: it.id,
        sortOrder: it.sortOrder,
        name: it.name,
        quantityNote: it.quantityNote ?? "",
        estimatedAmount: bigIntToNumber(it.estimatedAmount),
        isBundledInCategory: it.isBundledInCategory,
        isPriceTbd: it.isPriceTbd,
      })),
    };
  });

  const computedCategoryTotal = categories.reduce(
    (sum, c) => sum + c.allocatedAmount,
    0
  );
  const overrideTarget =
    event.targetBudget !== null && event.targetBudget !== undefined
      ? bigIntToNumber(event.targetBudget)
      : null;
  const totalBudgetUgx =
    overrideTarget && overrideTarget > 0 ? overrideTarget : computedCategoryTotal;

  const totalConfirmedUgx = event.contributions
    .filter((c) => c.status === "CONFIRMED")
    .reduce((sum, c) => sum + bigIntToNumber(c.amount), 0);

  const totalPledgedUgx = event.contributions
    .filter((c) => c.status === "PLEDGED")
    .reduce((sum, c) => sum + bigIntToNumber(c.amount), 0);

  const totalPledgedOrConfirmedUgx = totalConfirmedUgx + totalPledgedUgx;
  const fundingGapUgx = Math.max(0, totalBudgetUgx - totalConfirmedUgx);

  const guests = event.rsvps.map((r, index) => {
    const memberName = r.user.member?.fullName || "Family Guest";
    const parsed = parseRsvpNote(r.note, memberName);
    const accompanyingCount = Math.max(0, r.guestCount);
    const partyHeadcount = r.status === "GOING" ? 1 + accompanyingCount : 0;

    return {
      index: index + 1,
      id: r.id,
      guestName: parsed.guestName,
      nickname: r.user.member?.nickname ?? "",
      companionNote: parsed.companionNote,
      phoneWhatsapp: r.user.phoneWhatsapp ?? "",
      email: r.user.email ?? "",
      status: r.status,
      accompanyingCount,
      partyHeadcount,
      updatedAtLabel: new Date(r.updatedAt).toLocaleDateString("en-UG", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
    };
  });

  const goingGuests = guests.filter((g) => g.status === "GOING");
  const maybeGuests = guests.filter((g) => g.status === "MAYBE");
  const notGoingGuests = guests.filter((g) => g.status === "NOT_GOING");
  const goingHeadcount = goingGuests.reduce(
    (sum, g) => sum + g.partyHeadcount,
    0
  );

  const contributions = event.contributions.map((c, idx) => ({
    index: idx + 1,
    id: c.id,
    contributorName: c.user.member?.fullName || "Family Member",
    phoneWhatsapp: c.user.phoneWhatsapp ?? "",
    amount: bigIntToNumber(c.amount),
    currency: c.currency || event.currency || "UGX",
    status: c.status,
    paymentMethod: c.paymentMethod ?? "",
    referenceCode: c.referenceCode ?? "",
    note: c.note ?? "",
    createdAtLabel: new Date(c.createdAt).toLocaleDateString("en-UG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
  }));

  return {
    id: event.id,
    title: event.title,
    description: event.description ?? "",
    footerNote:
      event.footerNote ??
      "Comments, suggestions and contributions are highly encouraged.",
    currency: event.currency || "UGX",
    dateLabel: event.eventDate
      ? new Date(event.eventDate).toLocaleDateString("en-UG", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "TBD",
    locationLabel: event.location ?? "TBD",
    exportedAtLabel: new Date().toLocaleString("en-UG", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    goingHeadcount,
    goingEntriesCount: goingGuests.length,
    maybeEntriesCount: maybeGuests.length,
    notGoingEntriesCount: notGoingGuests.length,
    totalBudgetUgx,
    computedCategoryTotal,
    overrideTarget,
    totalConfirmedUgx,
    totalPledgedUgx,
    totalPledgedOrConfirmedUgx,
    fundingGapUgx,
    categories,
    guests,
    contributions,
  };
}

export function formatUgx(amount: number, currency = "UGX") {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString("en-US")}`;
}