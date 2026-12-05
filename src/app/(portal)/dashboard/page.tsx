import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  GitBranch,
  HeartHandshake,
  History,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

function formatUgx(amount: number) {
  return `UGX ${amount.toLocaleString("en-UG")}`;
} 

export default async function DashboardPage() {
    const user = await requireApprovedMember();

    const [
        totalMembers,
        livingMembers,
        totalUnions,
        pendingApprovals,
        featuredEvent,
        recentLogs,
    ] = await Promise.all([
        prisma.member.count(),
        prisma.member.count({ where: { isLiving: true } }),
        prisma.familyUnion.count(),
        prisma.user.count({ where: { status: "PENDING" } }),
        prisma.event.findFirst({
          where: { isFeatured: true },
          orderBy: { eventDate: "asc" },
          include: {
            contributions: {
              select: {
                amount: true,
                status: true,
              },
            },
            budgetCategories: {
              select: {
                id: true,
                name: true,
                allocatedAmount: true,
              },
            },
          },
        }),
        prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            include: {
                actor: {
                    select: {
                        email: true,
                        member: {
                            select: {
                                fullName: true,
                            },
                        },
                    },
                },
            },
        }),
    ]);

    const targetBudget = featuredEvent?.targetBudget
        ? Number(featuredEvent.targetBudget)
        : 3_205_000;

    const pledgedOrPaidTotal = featuredEvent
      ? featuredEvent.contributions.reduce(
          (sum: number, c: { amount: bigint }) => sum + Number(c.amount),
          0
      )
      : 0;

    const progressPercent =
      targetBudget > 0
      ? Math.min(100, Math.round((pledgedOrPaidTotal / targetBudget) * 100))
      : 0;
    const budgetTotal =
      featuredEvent?.budgetCategories.reduce(
        (sum, cat) => sum + Number(cat.allocatedAmount ?? 0),
        0
      ) ?? 0;
    const tbdCount = featuredEvent
        ? featuredEvent.budgetCategories.filter((item) => item.allocatedAmount === null).length
        : 3;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
            <Users className="h-3.5 w-3.5" /> Mbiine Family Overview
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Welcome back{user.email ? `, ${user.email}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Track living family tree growth, recent updates, and preparations for the December 23 gathering.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/tree"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <GitBranch className="h-4 w-4" /> Open 3D Tree
          </Link>
          <Link
            href={`/events/${featuredEvent?.id ?? "event-dec23-gettogether"}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            <CalendarDays className="h-4 w-4" /> Dec 23 Gathering
          </Link>
        </div>
      </div>

      {/* Tree & Gathering KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-cyan-500/25 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Tree Members
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {totalMembers}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {livingMembers} marked living across {totalUnions} family unions
          </p>
        </div>

        <div className="rounded-2xl border border-amber-400/30 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Dec 23 Target Budget
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {formatUgx(targetBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {tbdCount > 0
              ? `Excludes ${tbdCount} TBD item(s) (Beer, Tents, Chairs)`
              : "All listed items priced"}
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/25 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Contributions Logged
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {formatUgx(pledgedOrPaidTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {progressPercent}% of priced budget target
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pending Approvals
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {pendingApprovals}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {user.role === "ADMIN" || user.role === "ELDER" ? (
              <Link
                href="/elder-desk"
                className="font-semibold text-amber-600 hover:underline dark:text-amber-300"
              >
                Review in Elder Desk →
              </Link>
            ) : (
              "Verified by Elders & Admins"
            )}
          </p>
        </div>
      </section>

      {/* December 23 Gathering Spotlight + Recent Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* December 23 Gathering Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <HeartHandshake className="h-3.5 w-3.5" /> Upcoming Gathering
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                December 23
              </span>
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              {featuredEvent?.title ?? "December 23 Family Get-Together"}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {featuredEvent?.description ??
                "Annual family reunion covering food, sauce, vegetables, fruits, ebirungo, accompaniments, drinks, and gathering logistics."}
            </p>

            {/* Progress Bar */}
            <div className="mt-5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-600 dark:text-slate-300">
                  Contribution Progress
                </span>
                <span className="font-bold text-cyan-600 dark:text-cyan-400">
                  {progressPercent}%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: "var(--mbiine-cyan)",
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {formatUgx(pledgedOrPaidTotal)} raised of{" "}
                <strong className="text-slate-900 dark:text-white">
                  {formatUgx(targetBudget)}
                </strong>
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
            <Link
              href={`/events/${featuredEvent?.id ?? "event-dec23-gettogether"}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              RSVP, View Budget &amp; Log Contribution
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="rounded-2xl border border-cyan-500/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-white/10">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Recent Family Activity
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Audited
            </span>
          </div>

          {recentLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No recent activity recorded yet. Adding relatives, approving members, or logging contributions will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200/80 dark:divide-white/10">
              {recentLogs.map((log) => {
                const actorName =
                  log.actor?.member?.fullName ??
                  log.actor?.email ??
                  "Family Member";

                return (
                  <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {log.action.replaceAll("_", " ")}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(log.createdAt).toLocaleString("en-UG", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {log.details ?? `${log.entityType} updated`} —{" "}
                      <span className="font-medium text-cyan-700 dark:text-cyan-300">
                        {actorName}
                      </span>
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}