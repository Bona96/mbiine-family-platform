import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatUgx, getEventExportPayload } from "@/lib/event-export";
import EventBudgetShareClient from "@/components/share/EventBudgetShareClient";

type Props = {
  params: Promise<{ eventId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params;
  const data = await getEventExportPayload(eventId);

  if (!data) {
    return { title: "Event Budget Not Found — Mbiine Family" };
  }

  const categorySummary = data.categories
    .map((c) => `${c.name}: ${formatUgx(c.allocatedAmount, data.currency)}`)
    .join(" • ");

  const description = [
    `📅 ${data.dateLabel} | 📍 ${data.locationLabel} | 👥 ${data.goingHeadcount} Going`,
    `💰 Total: ${formatUgx(data.totalBudgetUgx, data.currency)} (Confirmed: ${formatUgx(data.totalConfirmedUgx, data.currency)})`,
    categorySummary,
  ]
    .filter(Boolean)
    .join(" — ");

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000";

  return {
    title: `${data.title} — Tentative Budget | Mbiine Family`,
    description,
    openGraph: {
      title: `${data.title} — ${formatUgx(data.totalBudgetUgx, data.currency)}`,
      description,
      url: `${appUrl.replace(/\/$/, "")}/share/events/${eventId}`,
      siteName: "Mbiine Family Portal",
      type: "website",
    },
  };
}

export default async function PublicEventBudgetPage({ params }: Props) {
  const { eventId } = await params;
  const data = await getEventExportPayload(eventId);

  if (!data) notFound();

  const formattedTotals = {
    totalBudget: formatUgx(data.totalBudgetUgx, data.currency),
    confirmed: formatUgx(data.totalConfirmedUgx, data.currency),
    pledgedOrConfirmed: formatUgx(data.totalPledgedOrConfirmedUgx, data.currency),
  };

  const formattedCategories = data.categories.map((cat) => ({
    id: cat.id,
    allocatedLabel: formatUgx(cat.allocatedAmount, data.currency),
    items: cat.items.map((item) => ({
      id: item.id,
      displayName: item.quantityNote ? `${item.name} (${item.quantityNote})` : item.name,
      amountLabel: item.isPriceTbd
        ? "TBD"
        : item.isBundledInCategory
          ? "Bundled"
          : formatUgx(item.estimatedAmount, data.currency),
    })),
  }));

  const safeData = {
    eventId,
    title: data.title,
    description: data.description,
    footerNote: data.footerNote,
    dateLabel: data.dateLabel,
    locationLabel: data.locationLabel,
    goingHeadcount: data.goingHeadcount,
    currency: data.currency,
    totalBudgetUgx: Number(data.totalBudgetUgx),
    totalConfirmedUgx: Number(data.totalConfirmedUgx),
    totalPledgedOrConfirmedUgx: Number(data.totalPledgedOrConfirmedUgx),
    categories: data.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      notes: cat.notes,
      allocatedAmount: Number(cat.allocatedAmount),
      items: cat.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantityNote: item.quantityNote,
        estimatedAmount: Number(item.estimatedAmount),
        isBundledInCategory: item.isBundledInCategory,
        isPriceTbd: item.isPriceTbd,
      })),
    })),
  };

  return (
    <EventBudgetShareClient
      data={safeData}
      formattedTotals={formattedTotals}
      formattedCategories={formattedCategories}
    />
  );
}