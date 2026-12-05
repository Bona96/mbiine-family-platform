import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";
import { prisma } from "@/lib/prisma";
import { ThemeProvider, ThemeTokens } from "@/components/theme/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mbiine Family Platform",
  description: "Private family tree, gatherings, and heritage space",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let config: Awaited<ReturnType<typeof prisma.themeConfig.findUnique>> = null;
  try {
    config = await prisma.themeConfig.findUnique({
      where: { id: "default" },
    });
  } catch {
    config = null;
  }

  const initialTokens: ThemeTokens = {
    brandName: config?.brandName ?? "MBIINE",
    primaryColor: config?.primaryColor ?? "#06b6d4",
    secondaryColor: config?.secondaryColor ?? "#f8fafc",
    accentColor: config?.accentColor ?? "#eab308",
    darkSurfaceColor: config?.darkSurfaceColor ?? "#07131a",
    lightSurfaceColor: config?.lightSurfaceColor ?? "#ffffff",
    defaultMode: config?.defaultMode === "light" ? "light" : "dark",
    allowUserModeSwitch: config?.allowUserModeSwitch ?? true,
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--mbiine-surface)] text-slate-900 antialiased dark:text-slate-100">
        <SessionProvider>
          <ThemeProvider initialTokens={initialTokens}>
            {children}
            <Toaster richColors position="top-right" />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}