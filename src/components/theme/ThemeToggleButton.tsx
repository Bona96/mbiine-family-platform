"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useMbiineTheme } from "@/components/theme/ThemeProvider";

interface ThemeToggleButtonProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggleButton({
  className = "",
  showLabel = true,
}: ThemeToggleButtonProps) {
  const { tokens, mode, setMode } = useMbiineTheme();

  if (!tokens.allowUserModeSwitch) {
    return null;
  }

  const isDark = mode === "dark";

  return (
    <button
      type="button"
      onClick={() => setMode(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-mbiine-cyan/35 bg-mbiine-white/90 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:border-mbiine-gold/60 hover:bg-mbiine-gold/15 dark:border-mbiine-white/15 dark:bg-slate-900/80 dark:text-mbiine-white dark:hover:bg-white/10 ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 text-mbiine-gold" />
          {showLabel && <span>Light</span>}
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-mbiine-cyan" />
          {showLabel && <span>Dark</span>}
        </>
      )}
    </button>
  );
}