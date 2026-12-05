"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Use a 6-digit hex color like #06b6d4");

const UpdateThemeSchema = z.object({
  brandName: z.string().trim().min(2).max(40),
  primaryColor: hexColorSchema, // Cyan default: #06b6d4
  secondaryColor: hexColorSchema, // White default: #f8fafc
  accentColor: hexColorSchema, // Gold default: #eab308
  darkSurfaceColor: hexColorSchema,
  lightSurfaceColor: hexColorSchema,
  defaultMode: z.enum(["dark", "light"]),
  allowUserModeSwitch: z.boolean(),
});

export type UpdateThemeInput = z.infer<typeof UpdateThemeSchema>;

export async function updateThemeSettings(rawInput: UpdateThemeInput) {
  const actor = await requireApprovedMember();

  if (actor.role !== "ADMIN") {
    return {
      ok: false as const,
      error: "Only an Admin can update platform theme and mode settings.",
    };
  }

  const parsed = UpdateThemeSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid theme values.",
    };
  }

  const data = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.themeConfig.upsert({
        where: { id: "default" },
        update: {
          brandName: data.brandName,
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor,
          accentColor: data.accentColor,
          darkSurfaceColor: data.darkSurfaceColor,
          lightSurfaceColor: data.lightSurfaceColor,
          defaultMode: data.defaultMode,
          allowUserModeSwitch: data.allowUserModeSwitch,
        },
        create: {
          id: "default",
          brandName: data.brandName,
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor,
          accentColor: data.accentColor,
          darkSurfaceColor: data.darkSurfaceColor,
          lightSurfaceColor: data.lightSurfaceColor,
          defaultMode: data.defaultMode,
          allowUserModeSwitch: data.allowUserModeSwitch,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "THEME_SETTINGS_UPDATED",
          entityType: "ThemeConfig",
          entityId: "default",
          details: `Updated palette (${data.primaryColor} / ${data.secondaryColor} / ${data.accentColor}) and default mode (${data.defaultMode})`,
          actorId: actor.id,
        },
      });
    });

    revalidatePath("/", "layout");

    return {
      ok: true as const,
      message: "Dynamic theme and mode settings saved.",
    };
  } catch (error) {
    console.error("Failed to update theme settings:", error);
    return {
      ok: false as const,
      error: "Could not save theme settings. Please try again.",
    };
  }
}