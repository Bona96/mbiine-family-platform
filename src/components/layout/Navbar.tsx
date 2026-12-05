"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  TreePine,
  Users,
  X,
} from "lucide-react";
import { signOutFamilyMember } from "@/actions/auth-signout";

export interface NavbarUserDto {
  name?: string | null;
  email?: string | null;
  role?: string | null;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/members", label: "Members", icon: Users },
  { href: "/family-tree", label: "Family Tree", icon: TreePine },
];

export function Navbar({ user }: { user?: NavbarUserDto | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();

  const isElderOrAdmin = user?.role === "ADMIN" || user?.role === "ELDER";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const handleSignOut = () => {
    startSignOut(async () => {
      await signOutFamilyMember();
    });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-mbiine-white/95 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Mark */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="flex shrink-0 items-center gap-2.5 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mbiine-cyan text-sm font-black text-slate-950 shadow-xs">
            M
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-slate-900 dark:text-mbiine-white">
              Mbiine Family
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-mbiine-gold">
              Heritage & Gatherings
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-mbiine-cyan text-slate-950 shadow-xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-mbiine-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isElderOrAdmin && (
            <Link
              href="/elder-desk"
              aria-current={isActive("/elder-desk") ? "page" : undefined}
              className={`ml-1 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                isActive("/elder-desk")
                  ? "border-mbiine-gold bg-mbiine-gold text-slate-950"
                  : "border-mbiine-gold/50 bg-mbiine-gold/15 text-amber-900 hover:bg-mbiine-gold/25 dark:text-mbiine-gold"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Elder Desk</span>
            </Link>
          )}
        </nav>

        {/* Desktop Account Pill + Sign Out */}
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-white/10 dark:bg-slate-900">
                <span className="max-w-[140px] truncate font-semibold text-slate-800 dark:text-slate-200">
                  {user.name || user.email || "Member"}
                </span>
                {user.role && (
                  <span className="rounded-md bg-mbiine-cyan/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-900 dark:text-mbiine-cyan">
                    {user.role}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={isSigningOut}
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-400 hover:bg-rose-500/10 hover:text-rose-700 disabled:opacity-50 dark:border-white/15 dark:text-slate-200 dark:hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="rounded-xl bg-mbiine-cyan px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Collapsible Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-slate-200 bg-mbiine-white px-4 py-4 dark:border-white/10 dark:bg-slate-950 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-mbiine-cyan text-slate-950"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {isElderOrAdmin && (
              <Link
                href="/elder-desk"
                onClick={() => setMobileOpen(false)}
                aria-current={isActive("/elder-desk") ? "page" : undefined}
                className={`mt-1 flex min-h-11 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition ${
                  isActive("/elder-desk")
                    ? "border-mbiine-gold bg-mbiine-gold text-slate-950"
                    : "border-mbiine-gold/50 bg-mbiine-gold/15 text-amber-900 dark:text-mbiine-gold"
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Elder Desk</span>
              </Link>
            )}
          </nav>

          <div className="mt-4 space-y-3 border-t border-slate-200 pt-3 text-xs dark:border-white/10">
            {user ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                    {user.name || user.email || "Signed-in Member"}
                  </span>
                  {user.role && (
                    <span className="rounded-md bg-mbiine-cyan/20 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-900 dark:text-mbiine-cyan">
                      {user.role}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </>
            ) : (
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-xl bg-mbiine-cyan py-2.5 text-center text-sm font-bold text-slate-950"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}