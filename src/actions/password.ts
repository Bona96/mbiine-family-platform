"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128, "New password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a new password different from your current password.",
    path: ["newPassword"],
  });

export async function changeMemberPassword(rawInput: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const actor = await requireApprovedMember();

  const parsed = ChangePasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Check your password details.",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: actor.id },
    select: {
      id: true,
      passwordHash: true,
      mustChangePassword: true,
    },
  });

  if (!dbUser || !dbUser.passwordHash) {
    return {
      ok: false as const,
      error: "Account password is not configured yet.",
    };
  }

  const isCurrentValid = await bcrypt.compare(
    parsed.data.currentPassword,
    dbUser.passwordHash
  );

  if (!isCurrentValid) {
    return {
      ok: false as const,
      error: "Current password is incorrect.",
    };
  }

  const wasFirstLogin = dbUser.mustChangePassword;
  const nextPasswordHash = await bcrypt.hash(parsed.data.newPassword, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: actor.id },
        data: {
          passwordHash: nextPasswordHash,
          mustChangePassword: false,
        },
      });

      await tx.auditLog.create({
        data: {
          action: wasFirstLogin
            ? "FIRST_LOGIN_PASSWORD_CHANGED"
            : "PASSWORD_CHANGED",
          entityType: "User",
          entityId: actor.id,
          details: wasFirstLogin
            ? "Member replaced temporary password on first login"
            : "Member updated password from account settings",
          actorId: actor.id,
        },
      });
    });

    revalidatePath("/dashboard");
    revalidatePath("/settings");
    revalidatePath("/change-password");

    return {
      ok: true as const,
      message: "Password updated successfully.",
    };
  } catch (error) {
    console.error("Password update failed:", error);
    return {
      ok: false as const,
      error: "Could not update password. Please try again.",
    };
  }
}

export const completeFirstLoginPasswordChange = changeMemberPassword;