"use client";

import { useEffect, useState } from "react";

export interface ShareBudgetItem {
  id: string;
  name: string;
  quantityNote?: string | null;
  estimatedAmount: number | bigint;
  isBundledInCategory?: boolean;
  isPriceTbd?: boolean;
}

export interface ShareBudgetCategory {
  id: string;
  name: string;
  notes?: string | null;
  allocatedAmount: number | bigint;
  items: ShareBudgetItem[];
}

export interface ShareEventPayload {
  eventId: string;
  title: string;
  description?: string | null;
  footerNote?: string | null;
  dateLabel: string;
  locationLabel: string;
  goingHeadcount: number;
  currency: string;
  totalBudgetUgx: number | bigint;
  totalConfirmedUgx: number | bigint;
  totalPledgedOrConfirmedUgx: number | bigint;
  categories: ShareBudgetCategory[];
}

interface Props {
  data: ShareEventPayload;
  formattedTotals: {
    totalBudget: string;
    confirmed: string;
    pledgedOrConfirmed: string;
  };
  formattedCategories: Array<{
    id: string;
    allocatedLabel: string;
    items: Array<{
      id: string;
      displayName: string;
      amountLabel: string;
    }>;
  }>;
}

const THEME_STORAGE_KEY = "mbiine-theme-mode";

export default function EventBudgetShareClient({
  data,
  formattedTotals,
  formattedCategories,
}: Props) {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [openCategoryIds, setOpenCategoryIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const shouldBeDark = saved ? saved === "dark" : true;
    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  function handleToggleTheme() {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
  }

  function toggleCategory(categoryId: string) {
    setOpenCategoryIds((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  }

  function setAllCategories(expanded: boolean) {
    const nextState: Record<string, boolean> = {};
    for (const cat of data.categories) {
      nextState[cat.id] = expanded;
    }
    setOpenCategoryIds(nextState);
  }

  const formattedMap = new Map(formattedCategories.map((c) => [c.id, c]));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 transition-colors dark:bg-[#07131a] dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-2xl border border-cyan-500/30 bg-white p-6 shadow-sm dark:bg-slate-900/90">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Mbiine Family Event Budget Summary
              </p>
              <h1 className="mt-1 text-2xl font-bold">{data.title}</h1>
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={isDark}
              className="shrink-0 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {isDark ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>
          </div>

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
              <p className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
                Total Budget
              </p>
              <p className="mt-0.5 text-base font-bold">
                {formattedTotals.totalBudget}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <p className="text-[11px] uppercase text-emerald-700 dark:text-emerald-300">
                Confirmed
              </p>
              <p className="mt-0.5 text-base font-bold text-emerald-800 dark:text-emerald-200">
                {formattedTotals.confirmed}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
              <p className="text-[11px] uppercase text-amber-700 dark:text-amber-300">
                Confirmed + Pledged
              </p>
              <p className="mt-0.5 text-base font-bold text-amber-800 dark:text-amber-200">
                {formattedTotals.pledgedOrConfirmed}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <a
                href={`/api/events/${data.eventId}/export/pdf`}
                className="rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Download PDF
              </a>
              <a
                href={`/api/events/${data.eventId}/export/xlsx`}
                className="rounded-lg border border-amber-500/40 px-3.5 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
              >
                Download Excel (.xlsx)
              </a>
            </div>

            {data.categories.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setAllCategories(true)}
                  className="rounded-md px-2 py-1 font-medium text-cyan-700 hover:bg-cyan-500/10 dark:text-cyan-400"
                >
                  Expand all
                </button>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() => setAllCategories(false)}
                  className="rounded-md px-2 py-1 font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Collapse all
                </button>
              </div>
            )}
          </div>
        </header>

        <section className="space-y-3">
          {data.categories.map((cat) => {
            const isOpen = Boolean(openCategoryIds[cat.id]);
            const fmtCat = formattedMap.get(cat.id);
            const itemCount = cat.items.length;

            return (
              <div
                key={cat.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900/90"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="text-xs font-bold text-slate-400 transition-transform"
                      >
                        {isOpen ? "▾" : "▸"}
                      </span>
                      <h2 className="text-base font-bold">{cat.name}</h2>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                    </div>
                    {cat.notes && (
                      <p className="mt-1 pl-5 text-xs text-slate-500 dark:text-slate-400">
                        {cat.notes}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 text-sm font-bold text-cyan-600 dark:text-cyan-400">
                    {fmtCat?.allocatedLabel ?? ""}
                  </span>
                </button>

                {isOpen && cat.items.length > 0 && (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 px-5 py-2 text-sm dark:divide-white/10 dark:border-white/10">
                    {cat.items.map((item) => {
                      const fmtItem = fmtCat?.items.find((i) => i.id === item.id);
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-2 text-xs"
                        >
                          <span>
                            {item.name}
                            {item.quantityNote ? ` (${item.quantityNote})` : ""}
                          </span>
                          <span className="shrink-0 font-medium">
                            {fmtItem?.amountLabel ?? ""}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </section>

        {data.footerNote && (
          <footer className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-4 text-center text-xs italic text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            {data.footerNote}
          </footer>
        )}
      </div>
    </main>
  );
}