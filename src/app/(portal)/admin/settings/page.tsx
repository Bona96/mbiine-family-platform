import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";
import { AdminThemeSettingsClient } from "@/components/theme/AdminThemeSettingsClient";
import { ThemeTokens } from "@/components/theme/ThemeProvider";

export default async function AdminSettingsPage() {
  const user = await requireApprovedMember();

  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const config = await prisma.themeConfig.findUnique({
    where: { id: "default" },
  });

  const initialConfig: ThemeTokens = {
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
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Admin Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Manage platform branding, dynamic Cyan/White/Gold colors, and dark/light mode behavior.
        </p>
      </div>

      <AdminThemeSettingsClient initialConfig={initialConfig} />
    </main>
  );
}