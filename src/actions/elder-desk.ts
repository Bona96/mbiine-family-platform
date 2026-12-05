"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

export async function getElderDeskData() {
  const actor = await requireApprovedMember();

  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Access restricted to Elders and Admins.",
      pendingRequests: [] as PendingJoinItem[],
      approvedCount: 0,
    };
  }

  const [pendingUsers, approvedCount] = await Promise.all([
    prisma.user.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: {
        member: true,
      },
    }),
    prisma.user.count({
      where: { status: "APPROVED" },
    }),
  ]);

  const pendingRequests: PendingJoinItem[] = pendingUsers.map((u) => ({
    id: u.id,
    email: u.email,
    phoneWhatsapp: u.phoneWhatsapp,
    preferredChannel: u.preferredChannel,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt.toISOString(),
    member: u.member
      ? {
          id: u.member.id,
          fullName: u.member.fullName,
          bio: u.member.bio,
          verifiedByElder: u.member.verifiedByElder,
        }
      : null,
  }));

  return {
    ok: true as const,
    actorRole: actor.role,
    pendingRequests,
    approvedCount,
  };
}

export interface PendingJoinItem {
  id: string;
  email: string | null;
  phoneWhatsapp: string | null;
  preferredChannel: "EMAIL" | "WHATSAPP";
  role: "ADMIN" | "ELDER" | "MEMBER";
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  createdAt: string;
  member: {
    id: string;
    fullName: string;
    bio: string | null;
    verifiedByElder: boolean;
  } | null;
}

const RejectRequestSchema = z.object({
  userId: z.string().min(1),
});

export async function rejectPendingMember(rawInput: { userId: string }) {
  const actor = await requireApprovedMember();

  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return { ok: false as const, error: "Only Elders or Admins can review requests." };
  }

  const parsed = RejectRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid request identifier." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: parsed.data.userId },
      data: { status: "SUSPENDED" },
    });

    await tx.auditLog.create({
      data: {
        action: "MEMBER_JOIN_REJECTED",
        entityType: "User",
        entityId: parsed.data.userId,
        details: `Marked pending request ${parsed.data.userId} as SUSPENDED`,
        actorId: actor.id,
      },
    });
  });

  revalidatePath("/elder-desk");
  return { ok: true as const, message: "Join request declined and logged." };
}