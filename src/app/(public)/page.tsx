import Link from "next/link";
import {
  CalendarDays,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ThemeToggleButton } from "@/components/theme/ThemeToggleButton";

export default async function LandingGatePage() {
  let brandName = "MBIINE";
  let featuredEvent: {
    id: string;
    title: string;
    eventDate: Date;
    targetBudget: bigint | null;
    currency: string;
  } | null = null;

  try {
    const [theme, event] = await Promise.all([
      prisma.themeConfig.findUnique({ where: { id: "default" } }),
      prisma.event.findFirst({
        where: { isFeatured: true },
        orderBy: { eventDate: "asc" },
      }),
    ]);
    if (theme?.brandName) brandName = theme.brandName;
    featuredEvent = event;
  } catch {
    // Allow public gate to render cleanly even before initial DB seed
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-10 sm:px-6">
      <div className="space-y-10">
        {/* Top Bar */}
        <header className="flex items-center justify-between border-b border-slate-200/80 pb-5 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{ backgroundColor: "var(--mbiine-cyan)" }}
            />
            <span className="text-lg font-extrabold tracking-wide text-slate-900 dark:text-white">
              {brandName} FAMILY
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggleButton />
            <Link
              href="/join"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-100 dark:hover:bg-white/10"
            >
              Join
            </Link>
            <Link
              href="/sign-in"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Sign In
            </Link>
          </div>
        </header>

        {/* Hero Gate */}
        <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Private Family Lineage &amp; Gatherings
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              A safe digital home for the{" "}
              <span
                className="underline decoration-2 underline-offset-4"
                style={{ textDecorationColor: "var(--mbiine-gold)" }}
              >
                {brandName}
              </span>{" "}
              family.
            </h1>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Access to the living 3D family tree, branch records, and event plans is locked to verified family members only. New requests are reviewed by Elders or Admins first, and passwords are delivered privately via email or WhatsApp.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/join"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <UserPlus className="h-4 w-4" /> Request to Join
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm font-semibold text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
              >
                <KeyRound className="h-4 w-4" /> Member Sign In
              </Link>
            </div>
          </div>

          {/* Security & Gathering Snapshot */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-cyan-500/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Privacy &amp; Care First
                </h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Putting family details online carries real data privacy and security risks. Cyber threats are real and not everyone means well, so we keep records behind role-checked sign-in, and by God&apos;s grace we shall be safe.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/30 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="h-5 w-5 text-amber-500 dark:text-amber-300" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {featuredEvent?.title ?? "December 23 Family Get-Together"}
                </h2>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                Date:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {featuredEvent
                    ? new Date(featuredEvent.eventDate).toLocaleDateString(
                        "en-UG",
                        { day: "numeric", month: "long", year: "numeric" }
                      )
                    : "December 23"}
                </strong>
                {featuredEvent?.targetBudget
                  ? ` • Listed budget: ${featuredEvent.currency} ${Number(
                      featuredEvent.targetBudget
                    ).toLocaleString()}`
                  : " • Listed budget: UGX 3,205,000"}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Sign in after approval to RSVP, view category items, and log contributions.
              </p>
            </div>
          </div>
        </section>

        {/* Three-Step Access Summary */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900/80">
            <Users className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              1. Request Access
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Submit your name, how you connect to the family, and your WhatsApp or email.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900/80">
            <ShieldCheck className="h-5 w-5 text-amber-500 dark:text-amber-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              2. Elder Check
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Elders verify family ties and send your password privately.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900/80">
            <KeyRound className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              3. Explore &amp; Contribute
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Sign in to grow the 3D tree, RSVP for gatherings, and track contributions.
            </p>
          </div>
        </section>
      </div>

      <footer className=" flex justify-between mt-12 border-t border-slate-200/80 pt-5 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        {brandName} Family Strong Ties &copy; {new Date().getFullYear()}. All rights reserved. 
        <div className="flex items-center gap-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Powered by{" "}
          </p>
          <Link
            href="https://nuwabiine-bonaventure.vercel.app/"
            className="font-semibold text-cyan-500 hover:underline"
          >
            Nuwabiine Bonaventure
          </Link>
        </div>
        
      </footer>
    </main>
  );
}