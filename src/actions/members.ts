"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

async function requireMemberEditor() {
  const actor = await requireApprovedMember();
  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    throw new Error("Only Admins and Elders can edit or delete family members.");
  }
  return actor;
}

const UpdateMemberSchema = z.object({
  memberId: z.string().min(1),
  fullName: z.string().min(2, "Full name is required").max(140),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  isLiving: z.boolean().default(true),
  generation: z.coerce.number().int().min(0).max(20).default(1),
  branchOrder: z.coerce.number().int().min(1).max(200).default(1),
  bio: z.string().max(1000).optional(),
  verifiedByElder: z.boolean().default(false),
});

export async function updateFamilyMember(rawInput: z.infer<typeof UpdateMemberSchema>) {
  try {
    const actor = await requireMemberEditor();
    const parsed = UpdateMemberSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid member details.",
      };
    }

    const {
      memberId,
      fullName,
      gender,
      isLiving,
      generation,
      branchOrder,
      bio,
      verifiedByElder,
    } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.member.update({
        where: { id: memberId },
        data: {
          fullName: fullName.trim(),
          gender: gender ?? null,
          isLiving,
          generation,
          branchOrder,
          bio: bio?.trim() || null,
          verifiedByElder,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "MEMBER_UPDATED",
          entityType: "Member",
          entityId: record.id,
          details: `Updated member "${record.fullName}" (Gen ${record.generation}, Branch ${record.branchOrder})`,
          actorId: actor.id,
        },
      });

      return record;
    });

    revalidatePath("/members");
    revalidatePath("/family-tree");
    revalidatePath("/dashboard");
    return {
      ok: true as const,
      memberId: updated.id,
      message: `Updated ${updated.fullName}.`,
    };
  } catch (err) {
    console.error("updateFamilyMember error:", err);
    return { ok: false as const, error: "Could not update member record." };
  }
}

export async function deleteFamilyMember(memberId: string) {
  try {
    const actor = await requireMemberEditor();

    await prisma.$transaction(async (tx) => {
      const target = await tx.member.findUnique({
        where: { id: memberId },
        select: { id: true, fullName: true, isRootAncestor: true },
      });

      if (!target) {
        throw new Error("Member not found.");
      }

      if (target.isRootAncestor) {
        throw new Error("The root ancestor record cannot be deleted.");
      }

      // Unlink any login user pointing to this member before deleting the member row
      await tx.user.updateMany({
        where: { memberId: target.id },
        data: { memberId: null },
      });

      await tx.member.delete({
        where: { id: target.id },
      });

      await tx.auditLog.create({
        data: {
          action: "MEMBER_DELETED",
          entityType: "Member",
          entityId: target.id,
          details: `Deleted member "${target.fullName}"`,
          actorId: actor.id,
        },
      });
    });

    revalidatePath("/members");
    revalidatePath("/family-tree");
    revalidatePath("/dashboard");
    return { ok: true as const, message: "Member removed from directory." };
  } catch (err) {
    console.error("deleteFamilyMember error:", err);
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Could not delete member record.",
    };
  }
}