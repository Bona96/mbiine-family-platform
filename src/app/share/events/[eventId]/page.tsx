import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatUgx, getEventExportPayload } from "@/lib/event-export";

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

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 dark:bg-[#07131a] dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-2xl border border-cyan-500/30 bg-white p-6 shadow-sm dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Mbiine Family Event Budget Summary
          </p>
          <h1 className="mt-1 text-2xl font-bold">{data.title}</h1>
          {data.description && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {data.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span>📅 {data.dateLabel}</span>
            <span>📍 {data.locationLabel}</span>
            <span>👥 {data.goingHeadcount} Confirmed Going</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/80">
              <p className="text-[11px] uppercase text-slate-500">Total Budget</p>
              <p className="mt-0.5 text-base font-bold">
                {formatUgx(data.totalBudgetUgx, data.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <p className="text-[11px] uppercase text-emerald-700 dark:text-emerald-300">
                Confirmed
              </p>
              <p className="mt-0.5 text-base font-bold text-emerald-800 dark:text-emerald-200">
                {formatUgx(data.totalConfirmedUgx, data.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
              <p className="text-[11px] uppercase text-amber-700 dark:text-amber-300">
                Confirmed + Pledged
              </p>
              <p className="mt-0.5 text-base font-bold text-amber-800 dark:text-amber-200">
                {formatUgx(data.totalPledgedOrConfirmedUgx, data.currency)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`/api/events/${eventId}/export/pdf`}
              className="rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Download PDF
            </a>
            <a
              href={`/api/events/${eventId}/export/xlsx`}
              className="rounded-lg border border-amber-500/40 px-3.5 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
            >
              Download Excel (.xlsx)
            </a>
          </div>
        </header>

        <section className="space-y-4">
          {data.categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
                <div>
                  <h2 className="text-base font-bold">{cat.name}</h2>
                  {cat.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat.notes}
                    </p>
                  )}
                </div>
                <span className="text-sm font-bold text-cyan-600 dark:text-cyan-400">
                  {formatUgx(cat.allocatedAmount, data.currency)}
                </span>
              </div>

              {cat.items.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-100 text-sm dark:divide-white/10">
                  {cat.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between py-2 text-xs"
                    >
                      <span>
                        {item.name}
                        {item.quantityNote ? ` (${item.quantityNote})` : ""}
                      </span>
                      <span className="font-medium">
                        {item.isPriceTbd
                          ? "TBD"
                          : item.isBundledInCategory
                            ? "Bundled"
                            : formatUgx(item.estimatedAmount, data.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>

        <footer className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-4 text-center text-xs italic text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {data.footerNote}
        </footer>
      </div>
    </main>
  );
}