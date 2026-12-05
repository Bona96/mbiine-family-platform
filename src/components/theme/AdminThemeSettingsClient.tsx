"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import { Moon, Palette, RotateCcw, Save, Sun } from "lucide-react";
import { updateThemeSettings } from "@/actions/theme";
import { ThemeTokens, useMbiineTheme } from "./ThemeProvider";

const DEFAULT_MBIINE_PALETTE: ThemeTokens = {
  brandName: "MBIINE",
  primaryColor: "#06b6d4",
  secondaryColor: "#f8fafc",
  accentColor: "#eab308",
  darkSurfaceColor: "#07131a",
  lightSurfaceColor: "#ffffff",
  defaultMode: "dark",
  allowUserModeSwitch: true,
};

export function AdminThemeSettingsClient({
  initialConfig,
}: {
  initialConfig: ThemeTokens;
}) {
  const { mode, setMode, updateTokens } = useMbiineTheme();
  const [isPending, startTransition] = useTransition();

  const [brandName, setBrandName] = useState(initialConfig.brandName);
  const [primaryColor, setPrimaryColor] = useState(initialConfig.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(
    initialConfig.secondaryColor
  );
  const [accentColor, setAccentColor] = useState(initialConfig.accentColor);
  const [darkSurfaceColor, setDarkSurfaceColor] = useState(
    initialConfig.darkSurfaceColor
  );
  const [lightSurfaceColor, setLightSurfaceColor] = useState(
    initialConfig.lightSurfaceColor
  );
  const [defaultMode, setDefaultMode] = useState<"dark" | "light">(
    initialConfig.defaultMode
  );
  const [allowUserModeSwitch, setAllowUserModeSwitch] = useState(
    initialConfig.allowUserModeSwitch
  );

  const syncLivePreview = (next: Partial<ThemeTokens>, nextMode?: "dark" | "light") => {
    updateTokens(next);
    if (nextMode) {
      setMode(nextMode);
    }
  };

  const handleResetDefaults = () => {
    setBrandName(DEFAULT_MBIINE_PALETTE.brandName);
    setPrimaryColor(DEFAULT_MBIINE_PALETTE.primaryColor);
    setSecondaryColor(DEFAULT_MBIINE_PALETTE.secondaryColor);
    setAccentColor(DEFAULT_MBIINE_PALETTE.accentColor);
    setDarkSurfaceColor(DEFAULT_MBIINE_PALETTE.darkSurfaceColor);
    setLightSurfaceColor(DEFAULT_MBIINE_PALETTE.lightSurfaceColor);
    setDefaultMode(DEFAULT_MBIINE_PALETTE.defaultMode);
    setAllowUserModeSwitch(DEFAULT_MBIINE_PALETTE.allowUserModeSwitch);
    syncLivePreview(DEFAULT_MBIINE_PALETTE, DEFAULT_MBIINE_PALETTE.defaultMode);
    toast.info("Reset preview to default Cyan, White & Gold palette");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await updateThemeSettings({
        brandName,
        primaryColor,
        secondaryColor,
        accentColor,
        darkSurfaceColor,
        lightSurfaceColor,
        defaultMode,
        allowUserModeSwitch,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-cyan-500/15 p-2.5 text-cyan-500">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Dynamic Theme &amp; Color Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize Cyan, White, and Gold tokens and switch between Dark and Light mode.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextMode = mode === "dark" ? "light" : "dark";
              setDefaultMode(nextMode);
              syncLivePreview({}, nextMode);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
          >
            {mode === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" /> Switch to Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-cyan-500" /> Switch to Dark Mode
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Brand Name & Default Mode */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Platform Title
          </label>
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => {
              setBrandName(e.target.value);
              syncLivePreview({ brandName: e.target.value });
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Default Mode for New Sessions
          </label>
          <select
            value={defaultMode}
            onChange={(e) => {
              const nextMode = e.target.value as "dark" | "light";
              setDefaultMode(nextMode);
              syncLivePreview({ defaultMode: nextMode }, nextMode);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
          >
            <option value="dark">Dark Mode</option>
            <option value="light">Light Mode</option>
          </select>
        </div>
      </div>

      {/* Cyan, White, Gold + Surface Color Pickers */}
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            {
              label: "Cyan (Primary Accent)",
              value: primaryColor,
              setter: setPrimaryColor,
              tokenKey: "primaryColor" as const,
            },
            {
              label: "White (Highlight / Contrast)",
              value: secondaryColor,
              setter: setSecondaryColor,
              tokenKey: "secondaryColor" as const,
            },
            {
              label: "Gold (Heritage / Elders)",
              value: accentColor,
              setter: setAccentColor,
              tokenKey: "accentColor" as const,
            },
          ] as const
        ).map(({ label, value, setter, tokenKey }) => (
          <div
            key={tokenKey}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-slate-950/60"
          >
            <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {label}
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={value}
                onChange={(e) => {
                  setter(e.target.value);
                  syncLivePreview({ [tokenKey]: e.target.value });
                }}
                className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <input
                type="text"
                value={value}
                onChange={(e) => {
                  setter(e.target.value);
                  if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                    syncLivePreview({ [tokenKey]: e.target.value });
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-slate-950/60">
          <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Dark Mode Surface
          </label>
          <div className="flex items-center gap-2.5">
            <input
              type="color"
              value={darkSurfaceColor}
              onChange={(e) => {
                setDarkSurfaceColor(e.target.value);
                syncLivePreview({ darkSurfaceColor: e.target.value });
              }}
              className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <input
              type="text"
              value={darkSurfaceColor}
              onChange={(e) => {
                setDarkSurfaceColor(e.target.value);
                if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                  syncLivePreview({ darkSurfaceColor: e.target.value });
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-slate-950/60">
          <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Light Mode Surface
          </label>
          <div className="flex items-center gap-2.5">
            <input
              type="color"
              value={lightSurfaceColor}
              onChange={(e) => {
                setLightSurfaceColor(e.target.value);
                syncLivePreview({ lightSurfaceColor: e.target.value });
              }}
              className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <input
              type="text"
              value={lightSurfaceColor}
              onChange={(e) => {
                setLightSurfaceColor(e.target.value);
                if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                  syncLivePreview({ lightSurfaceColor: e.target.value });
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950/50 dark:text-slate-200">
        <input
          type="checkbox"
          checked={allowUserModeSwitch}
          onChange={(e) => {
            setAllowUserModeSwitch(e.target.checked);
            syncLivePreview({ allowUserModeSwitch: e.target.checked });
          }}
          className="h-4 w-4 rounded accent-cyan-500"
        />
        Allow family members to switch between Dark and Light mode on their own devices
      </label>

      <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-white/10">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {isPending ? "Saving Settings..." : "Save Theme Settings"}
        </button>
      </div>
    </form>
  );
}