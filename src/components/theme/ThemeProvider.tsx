"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface ThemeTokens {
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  darkSurfaceColor: string;
  lightSurfaceColor: string;
  defaultMode: "dark" | "light";
  allowUserModeSwitch: boolean;
}

interface ThemeContextValue {
  tokens: ThemeTokens;
  mode: "dark" | "light";
  setMode: (next: "dark" | "light") => void;
  updateTokens: (next: Partial<ThemeTokens>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "mbiine-color-mode";

export function ThemeProvider({
  initialTokens,
  children,
}: {
  initialTokens: ThemeTokens;
  children: React.ReactNode;
}) {
  const [tokens, setTokens] = useState<ThemeTokens>(initialTokens);
  const [mode, setModeState] = useState<"dark" | "light">(
    initialTokens.defaultMode
  );

  useEffect(() => {
    setTokens(initialTokens);
  }, [initialTokens]);

  useEffect(() => {
    if (!initialTokens.allowUserModeSwitch) {
      setModeState(initialTokens.defaultMode);
      return;
    }

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setModeState(saved);
      } else {
        setModeState(initialTokens.defaultMode);
      }
    } catch {
      setModeState(initialTokens.defaultMode);
    }
  }, [initialTokens.allowUserModeSwitch, initialTokens.defaultMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", mode === "dark");
    root.style.setProperty("--mbiine-cyan", tokens.primaryColor);
    root.style.setProperty("--mbiine-white", tokens.secondaryColor);
    root.style.setProperty("--mbiine-gold", tokens.accentColor);
    root.style.setProperty(
      "--mbiine-surface",
      mode === "dark" ? tokens.darkSurfaceColor : tokens.lightSurfaceColor
    );
  }, [tokens, mode]);

  const setMode = useCallback(
    (next: "dark" | "light") => {
      if (!tokens.allowUserModeSwitch) return;
      setModeState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in restricted browser modes
      }
    },
    [tokens.allowUserModeSwitch]
  );

  const updateTokens = useCallback((next: Partial<ThemeTokens>) => {
    setTokens((prev) => ({ ...prev, ...next }));
  }, []);

  return (
    <ThemeContext.Provider value={{ tokens, mode, setMode, updateTokens }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useMbiineTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useMbiineTheme must be used within ThemeProvider");
  }
  return ctx;
}