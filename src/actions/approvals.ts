"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";
import { dispatchPrivateCredentials } from "@/lib/notifications";

const ApproveMemberSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["ADMIN", "ELDER", "MEMBER"]),
  channel: z.enum(["EMAIL", "WHATSAPP"]),
});

function generateTemporaryPassword(): string {
  return `Mbiine-${crypto.randomBytes(4).toString("hex")}`;
}

export async function approvePendingMember(rawInput: {
  userId: string;
  role: "ADMIN" | "ELDER" | "MEMBER";
  channel: "EMAIL" | "WHATSAPP";
}) {
  const actor = await requireApprovedMember();

  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only an Elder or Admin can approve family join requests.",
    };
  }

  const parsed = ApproveMemberSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: "Invalid approval details.",
    };
  }

  const { userId, role, channel } = parsed.data;

  if (role === "ADMIN" && actor.role !== "ADMIN") {
    return {
      ok: false as const,
      error: "Only an Admin can assign the Admin role.",
    };
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { member: true },
  });

  if (!targetUser) {
    return {
      ok: false as const,
      error: "Join request not found.",
    };
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          status: "APPROVED",
          role,
          preferredChannel: channel,
          passwordHash,
          mustChangePassword: true,
        },
      });

      if (targetUser.memberId) {
        await tx.member.update({
          where: { id: targetUser.memberId },
          data: { verifiedByElder: true },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "MEMBER_APPROVED",
          entityType: "User",
          entityId: userId,
          details: `Approved ${targetUser.member?.fullName ?? userId} as ${role} via ${channel}`,
          actorId: actor.id,
        },
      });
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.AUTH_URL ??
      "http://localhost:3000";
    const signInUrl = `${appUrl.replace(/\/$/, "")}/sign-in`;

    const delivery = await dispatchPrivateCredentials({
      fullName: targetUser.member?.fullName ?? "Family Member",
      email: targetUser.email,
      phoneWhatsapp: targetUser.phoneWhatsapp,
      channel,
      temporaryPassword,
      signInUrl,
    });

    revalidatePath("/elder-desk");
    revalidatePath("/dashboard");

    return {
      ok: true as const,
      message: delivery.message,
      delivery: {
        userId,
        memberName: targetUser.member?.fullName ?? "Family Member",
        channel: delivery.channel,
        deliveredAutomatically: delivery.deliveredAutomatically,
        whatsappUrl: delivery.whatsappUrl,
        temporaryPassword,
      },
    };
  } catch (error) {
    console.error("Failed to approve member:", error);
    return {
      ok: false as const,
      error: "Could not complete approval. Please try again.",
    };
  }
}