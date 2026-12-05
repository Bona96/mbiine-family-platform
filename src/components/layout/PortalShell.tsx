"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useMbiineTheme } from "@/components/theme/ThemeProvider";

interface PortalShellProps {
  userRole: "ADMIN" | "ELDER" | "MEMBER";
  userLabel: string;
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}

export function PortalShell({
  userRole,
  userLabel,
  onSignOut,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { tokens, mode, setMode } = useMbiineTheme();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/tree", label: "3D Family Tree", icon: GitBranch },
    { href: "/members", label: "Members", icon: Users },
    { href: "/events", label: "All Events", icon: CalendarDays },
    ...(userRole === "ADMIN" || userRole === "ELDER"
      ? [{ href: "/elder-desk", label: "Elder Desk", icon: ShieldCheck }]
      : []),
    ...(userRole === "ADMIN"
      ? [{ href: "/admin/settings", label: "Admin Settings", icon: Settings }]
      : []),
    { href: "/settings", label: "Account Settings", icon: UserCog },
  ];

  const isLinkActive = (href: string) => {
    if (pathname === href) return true;
    if (href === "/events" && pathname.startsWith("/events/")) {
      return pathname === "/events";
    }
    return href !== "/dashboard" && pathname.startsWith(`${href}/`);
  };

  const renderNavLinks = () => (
    <nav className="space-y-1" aria-label="Portal navigation">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = isLinkActive(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-cyan-500/15 font-semibold text-cyan-700 dark:text-cyan-300"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--mbiine-surface)] text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/85 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>

          <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: "var(--mbiine-cyan)" }}
            />
            <span className="text-base font-extrabold tracking-wide text-slate-900 dark:text-white">
              {tokens.brandName}
            </span>
          </Link>

          <span className="hidden shrink-0 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 sm:inline-block">
            {userRole}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400 md:inline">
            {userLabel}
          </span>

          {tokens.allowUserModeSwitch && (
            <button
              type="button"
              onClick={() => setMode(mode === "dark" ? "light" : "dark")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
              aria-label="Toggle color mode"
            >
              {mode === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-cyan-500" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          )}

          <form action={onSignOut}>
            <button
              type="submit"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-500/10 hover:text-rose-600 dark:border-white/15 dark:text-slate-200 dark:hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </form>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900 lg:hidden">
          {renderNavLinks()}
        </div>
      )}

      {/* Desktop Sidebar + Content */}
      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-60 shrink-0 border-r border-slate-200/80 p-4 dark:border-white/10 lg:block">
          {renderNavLinks()}
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}