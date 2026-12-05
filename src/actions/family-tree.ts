"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";
import type {
  FamilyUnionOption,
  LinkRelativePayload,
  RegisteredMemberOption,
} from "@/components/tree-3d/TreeRelativeLinkForm";

const AddRelativeSchema = z.object({
  anchorMemberId: z.string().min(1, "Please select a reference family member"),
  relationType: z.enum([
    "SON_OF",
    "DAUGHTER_OF",
    "CHILD_OF",
    "SPOUSE_OF",
    "PARENT_OF",
  ]),
  unionId: z.string().optional().nullable(),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  nickname: z.string().trim().max(60).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  birthYear: z.coerce.number().int().min(1800).max(2026).optional().nullable(),
  isLiving: z.boolean().default(true),
  bio: z.string().trim().max(500).optional(),
});

export type AddRelativeInput = z.infer<typeof AddRelativeSchema>;

const LinkRelativeSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("existing"),
    existingMemberId: z.string().min(1, "Please select a registered member"),
    linkType: z.enum(["CHILD_OF_UNION", "SPOUSE_OF_UNION"]),
    unionId: z.string().min(1, "Please select a family union"),
  }),
  z.object({
    mode: z.literal("new"),
    newMember: z.object({
      fullName: z.string().trim().min(2, "Full name is required").max(120),
      nickname: z.string().trim().max(60).optional(),
      gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
      birthYear: z.coerce.number().int().min(1800).max(2026).optional(),
      isLiving: z.boolean().default(true),
    }),
    linkType: z.enum(["CHILD_OF_UNION", "SPOUSE_OF_UNION"]),
    unionId: z.string().min(1, "Please select a family union"),
  }),
]);

const UpdateMemberProfileSchema = z.object({
  memberId: z.string().min(1),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  birthYear: z.coerce.number().int().min(1800).max(2026).nullable().optional(),
  nickname: z.string().trim().max(60).nullable().optional(),
  isLiving: z.boolean().optional(),
});

async function resolveActorUserId() {
  const sessionActor = await requireApprovedMember();

  const actor = await prisma.user.findFirst({
    where: {
      OR: [{ id: sessionActor.id }, { memberId: sessionActor.id }],
    },
    select: { id: true, role: true },
  });

  return actor;
}

async function findPotentialDuplicateMembers(
  fullName: string,
  birthYear?: number | null
) {
  const normalizedName = fullName.trim();

  const matches = await prisma.member.findMany({
    where: {
      fullName: {
        equals: normalizedName,
        mode: "insensitive",
      },
      ...(birthYear != null ? { birthYear } : {}),
    },
    select: {
      id: true,
      fullName: true,
      birthYear: true,
      generation: true,
      verifiedByElder: true,
      parentUnionId: true,
    },
    take: 5,
  });

  if (matches.length > 0 || birthYear == null) {
    return matches;
  }

  // Fallback check on matching name even if birthYear was left blank on one record
  return prisma.member.findMany({
    where: {
      fullName: {
        equals: normalizedName,
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      fullName: true,
      birthYear: true,
      generation: true,
      verifiedByElder: true,
      parentUnionId: true,
    },
    take: 5,
  });
}

function formatDuplicateError(
  fullName: string,
  matches: Array<{
    id: string;
    fullName: string;
    birthYear: number | null;
    generation: number;
    verifiedByElder: boolean;
  }>
) {
  const summary = matches
    .map((m) => {
      const yearPart = m.birthYear ? ` (${m.birthYear})` : "";
      const statusPart = m.verifiedByElder ? "verified" : "unverified/draft";
      return `${m.fullName}${yearPart} [Gen ${m.generation}, ${statusPart}, ID: ${m.id}]`;
    })
    .join("; ");

  return `A member named "${fullName}" already exists (${summary}). Link the existing member record instead of creating a duplicate.`;
}

export async function addRelativeToTree(rawInput: AddRelativeInput) {
  const actor = await resolveActorUserId();
  if (!actor) {
    return {
      ok: false as const,
      error:
        "Session user not found in database. Please sign out and sign in again.",
    };
  }

  const parsed = AddRelativeSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid member details",
    };
  }

  const data = parsed.data;

  const duplicates = await findPotentialDuplicateMembers(
    data.fullName,
    data.birthYear
  );
  if (duplicates.length > 0) {
    return {
      ok: false as const,
      error: formatDuplicateError(data.fullName, duplicates),
      duplicateMemberIds: duplicates.map((d) => d.id),
    };
  }

  const anchor = await prisma.member.findUnique({
    where: { id: data.anchorMemberId },
    include: {
      unionsAsFirst: true,
      unionsAsSecond: true,
    },
  });

  if (!anchor) {
    return {
      ok: false as const,
      error: "Selected reference member was not found",
    };
  }

  const inferredGender =
    data.relationType === "SON_OF"
      ? "MALE"
      : data.relationType === "DAUGHTER_OF"
        ? "FEMALE"
        : data.gender ?? null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      let targetGeneration = anchor.generation;
      let parentUnionId: string | null = null;
      let createdUnionId: string | null = null;

      if (data.relationType === "SPOUSE_OF") {
        targetGeneration = anchor.generation;
      } else if (data.relationType === "PARENT_OF") {
        targetGeneration = Math.max(0, anchor.generation - 1);
      } else {
        targetGeneration = anchor.generation + 1;

        if (data.unionId) {
          parentUnionId = data.unionId;
        } else {
          const existingUnion =
            anchor.unionsAsFirst[0] ?? anchor.unionsAsSecond[0];
          if (existingUnion) {
            parentUnionId = existingUnion.id;
          } else {
            const newUnion = await tx.familyUnion.create({
              data: {
                unionOrder: 1,
                partnerAId: anchor.id,
              },
            });
            parentUnionId = newUnion.id;
            createdUnionId = newUnion.id;
          }
        }
      }

      const newMember = await tx.member.create({
        data: {
          fullName: data.fullName,
          nickname: data.nickname || null,
          gender: inferredGender,
          birthYear: data.birthYear ?? null,
          isLiving: data.isLiving,
          isRootAncestor: false,
          generation: targetGeneration,
          bio: data.bio || null,
          parentUnionId,
        },
      });

      if (data.relationType === "SPOUSE_OF") {
        const existingCount =
          anchor.unionsAsFirst.length + anchor.unionsAsSecond.length;

        const union = await tx.familyUnion.create({
          data: {
            unionOrder: existingCount + 1,
            partnerAId: anchor.id,
            partnerBId: newMember.id,
          },
        });
        createdUnionId = union.id;

        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "SPOUSE_OF",
              sourceMemberId: anchor.id,
              targetMemberId: newMember.id,
            },
          },
          update: { verified: true },
          create: {
            type: "SPOUSE_OF",
            sourceMemberId: anchor.id,
            targetMemberId: newMember.id,
            verified: true,
          },
        });
      } else if (data.relationType === "PARENT_OF") {
        const parentUnion = await tx.familyUnion.create({
          data: {
            unionOrder: 1,
            partnerAId: newMember.id,
          },
        });
        createdUnionId = parentUnion.id;

        if (!anchor.parentUnionId) {
          await tx.member.update({
            where: { id: anchor.id },
            data: { parentUnionId: parentUnion.id },
          });
        }

        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "PARENT_OF",
              sourceMemberId: newMember.id,
              targetMemberId: anchor.id,
            },
          },
          update: { verified: true },
          create: {
            type: "PARENT_OF",
            sourceMemberId: newMember.id,
            targetMemberId: anchor.id,
            verified: true,
          },
        });
      } else if (parentUnionId) {
        const union = await tx.familyUnion.findUnique({
          where: { id: parentUnionId },
          select: { partnerAId: true, partnerBId: true },
        });

        if (union) {
          await tx.familyRelationship.upsert({
            where: {
              type_sourceMemberId_targetMemberId: {
                type: "PARENT_OF",
                sourceMemberId: union.partnerAId,
                targetMemberId: newMember.id,
              },
            },
            update: { verified: true },
            create: {
              type: "PARENT_OF",
              sourceMemberId: union.partnerAId,
              targetMemberId: newMember.id,
              verified: true,
            },
          });

          if (union.partnerBId) {
            await tx.familyRelationship.upsert({
              where: {
                type_sourceMemberId_targetMemberId: {
                  type: "PARENT_OF",
                  sourceMemberId: union.partnerBId,
                  targetMemberId: newMember.id,
                },
              },
              update: { verified: true },
              create: {
                type: "PARENT_OF",
                sourceMemberId: union.partnerBId,
                targetMemberId: newMember.id,
                verified: true,
              },
            });
          }
        }
      }

      await tx.auditLog.create({
        data: {
          action: "MEMBER_ADDED_TO_TREE",
          entityType: "Member",
          entityId: newMember.id,
          details: `Added ${newMember.fullName} (${data.relationType}) linked to ${anchor.fullName}`,
          actorId: actor.id,
        },
      });

      return { newMember, createdUnionId };
    });

    revalidatePath("/tree");
    revalidatePath("/members");
    revalidatePath("/dashboard");

    return {
      ok: true as const,
      member: result.newMember,
      createdUnionId: result.createdUnionId,
    };
  } catch (error) {
    console.error("Failed to add relative:", error);
    return {
      ok: false as const,
      error: "Could not save family member. Please try again.",
    };
  }
}

export async function linkRelativeToTree(rawInput: LinkRelativePayload) {
  const actor = await resolveActorUserId();
  if (!actor) {
    return {
      ok: false as const,
      error:
        "Session user not found in database. Please sign out and sign in again.",
    };
  }

  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only Elders and Admins can modify the family tree.",
    };
  }

  const parsed = LinkRelativeSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid tree link input",
    };
  }

  const data = parsed.data;

  if (data.mode === "new") {
    const duplicates = await findPotentialDuplicateMembers(
      data.newMember.fullName,
      data.newMember.birthYear
    );
    if (duplicates.length > 0) {
      return {
        ok: false as const,
        error: formatDuplicateError(data.newMember.fullName, duplicates),
        duplicateMemberIds: duplicates.map((d) => d.id),
      };
    }
  }

  const union = await prisma.familyUnion.findUnique({
    where: { id: data.unionId },
    include: {
      partnerA: { select: { id: true, fullName: true, generation: true } },
      partnerB: { select: { id: true, fullName: true } },
      children: { select: { id: true, branchOrder: true } },
    },
  });

  if (!union) {
    return { ok: false as const, error: "Selected family union was not found" };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const targetGeneration =
        data.linkType === "CHILD_OF_UNION"
          ? union.partnerA.generation + 1
          : union.partnerA.generation;

      const nextBranchOrder =
        data.linkType === "CHILD_OF_UNION"
          ? Math.max(0, ...union.children.map((c) => c.branchOrder)) + 1
          : 0;

      let memberRecord;

      if (data.mode === "existing") {
        const existing = await tx.member.findUnique({
          where: { id: data.existingMemberId },
        });
        if (!existing) {
          throw new Error("Selected registered member does not exist");
        }

        memberRecord = await tx.member.update({
          where: { id: existing.id },
          data: {
            generation: targetGeneration,
            branchOrder:
              data.linkType === "CHILD_OF_UNION"
                ? nextBranchOrder
                : existing.branchOrder,
            parentUnionId:
              data.linkType === "CHILD_OF_UNION"
                ? union.id
                : existing.parentUnionId,
            verifiedByElder: true,
          },
        });
      } else {
        memberRecord = await tx.member.create({
          data: {
            fullName: data.newMember.fullName,
            nickname: data.newMember.nickname || null,
            gender: data.newMember.gender ?? null,
            birthYear: data.newMember.birthYear ?? null,
            isLiving: data.newMember.isLiving,
            isRootAncestor: false,
            generation: targetGeneration,
            branchOrder: nextBranchOrder,
            verifiedByElder: true,
            parentUnionId: data.linkType === "CHILD_OF_UNION" ? union.id : null,
          },
        });
      }

      if (data.linkType === "CHILD_OF_UNION") {
        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "PARENT_OF",
              sourceMemberId: union.partnerAId,
              targetMemberId: memberRecord.id,
            },
          },
          update: { verified: true },
          create: {
            type: "PARENT_OF",
            sourceMemberId: union.partnerAId,
            targetMemberId: memberRecord.id,
            verified: true,
          },
        });

        if (union.partnerBId) {
          await tx.familyRelationship.upsert({
            where: {
              type_sourceMemberId_targetMemberId: {
                type: "PARENT_OF",
                sourceMemberId: union.partnerBId,
                targetMemberId: memberRecord.id,
              },
            },
            update: { verified: true },
            create: {
              type: "PARENT_OF",
              sourceMemberId: union.partnerBId,
              targetMemberId: memberRecord.id,
              verified: true,
            },
          });
        }
      } else {
        await tx.familyUnion.update({
          where: { id: union.id },
          data: { partnerBId: memberRecord.id },
        });

        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "SPOUSE_OF",
              sourceMemberId: union.partnerAId,
              targetMemberId: memberRecord.id,
            },
          },
          update: { verified: true },
          create: {
            type: "SPOUSE_OF",
            sourceMemberId: union.partnerAId,
            targetMemberId: memberRecord.id,
            verified: true,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "MEMBER_LINKED_TO_TREE",
          entityType: "Member",
          entityId: memberRecord.id,
          details: `Linked ${memberRecord.fullName} as ${data.linkType} on union ${union.id}`,
          actorId: actor.id,
        },
      });

      return memberRecord;
    });

    revalidatePath("/tree");
    revalidatePath("/members");
    revalidatePath("/elder-desk");
    revalidatePath("/dashboard");

    return { ok: true as const, member: result };
  } catch (error) {
    console.error("Failed to link relative to tree:", error);
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Could not link member to family tree.",
    };
  }
}

export async function reassignFamilyMemberBranch(input: {
  memberId: string;
  targetUnionId: string;
  linkType?: "CHILD_OF_UNION" | "SPOUSE_OF_UNION";
}) {
  const sessionActor = await requireApprovedMember();
  if (sessionActor.role !== "ADMIN" && sessionActor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only Elders and Admins can reassign family tree placements.",
    };
  }

  const actor = await prisma.user.findFirst({
    where: { OR: [{ id: sessionActor.id }, { memberId: sessionActor.id }] },
    select: { id: true },
  });
  if (!actor) {
    return {
      ok: false as const,
      error:
        "Your session has expired or your user record was reset. Please sign out and sign back in.",
    };
  }

  const linkType = input.linkType ?? "CHILD_OF_UNION";

  try {
    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.member.findUnique({
        where: { id: input.memberId },
        select: {
          id: true,
          fullName: true,
          generation: true,
          parentUnionId: true,
        },
      });
      if (!member) {
        throw new Error("Member not found.");
      }

      const targetUnion = await tx.familyUnion.findUnique({
        where: { id: input.targetUnionId },
        include: {
          partnerA: { select: { id: true, generation: true } },
          children: { select: { branchOrder: true } },
        },
      });
      if (!targetUnion) {
        throw new Error("Target family union not found.");
      }

      if (linkType === "SPOUSE_OF_UNION") {
        await tx.familyUnion.update({
          where: { id: targetUnion.id },
          data: { partnerBId: member.id },
        });

        await tx.familyRelationship.deleteMany({
          where: {
            type: "SPOUSE_OF",
            OR: [{ sourceMemberId: member.id }, { targetMemberId: member.id }],
          },
        });

        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "SPOUSE_OF",
              sourceMemberId: targetUnion.partnerAId,
              targetMemberId: member.id,
            },
          },
          update: { verified: true },
          create: {
            type: "SPOUSE_OF",
            sourceMemberId: targetUnion.partnerAId,
            targetMemberId: member.id,
            verified: true,
          },
        });

        const updatedSpouse = await tx.member.update({
          where: { id: member.id },
          data: {
            generation: targetUnion.partnerA.generation,
            verifiedByElder: true,
          },
        });

        await tx.auditLog.create({
          data: {
            action: "MEMBER_SPOUSE_REASSIGNED",
            entityType: "Member",
            entityId: member.id,
            details: `Reassigned spouse ${member.fullName} to union ${targetUnion.id}`,
            actorId: actor.id,
          },
        });

        return { member: updatedSpouse, cascadedCount: 0 };
      }

      const nextGeneration = targetUnion.partnerA.generation + 1;
      const generationDelta = nextGeneration - member.generation;
      const nextBranchOrder =
        Math.max(0, ...targetUnion.children.map((c) => c.branchOrder)) + 1;

      await tx.familyRelationship.deleteMany({
        where: {
          type: "PARENT_OF",
          targetMemberId: member.id,
        },
      });

      const parentIds = [targetUnion.partnerAId, targetUnion.partnerBId].filter(
        (id): id is string => Boolean(id)
      );

      for (const parentId of parentIds) {
        await tx.familyRelationship.upsert({
          where: {
            type_sourceMemberId_targetMemberId: {
              type: "PARENT_OF",
              sourceMemberId: parentId,
              targetMemberId: member.id,
            },
          },
          update: { verified: true },
          create: {
            type: "PARENT_OF",
            sourceMemberId: parentId,
            targetMemberId: member.id,
            verified: true,
          },
        });
      }

      const movedMember = await tx.member.update({
        where: { id: member.id },
        data: {
          parentUnionId: targetUnion.id,
          generation: nextGeneration,
          branchOrder: nextBranchOrder,
          verifiedByElder: true,
        },
      });

      let cascadedCount = 0;
      if (generationDelta !== 0) {
        const visited = new Set<string>([member.id]);
        const queue: string[] = [member.id];

        while (queue.length > 0) {
          const currentParentId = queue.shift()!;

          const unionsAsParent = await tx.familyUnion.findMany({
            where: {
              OR: [
                { partnerAId: currentParentId },
                { partnerBId: currentParentId },
              ],
            },
            select: { id: true },
          });

          const unionIds = unionsAsParent.map((u) => u.id);
          if (unionIds.length === 0) continue;

          const descendants = await tx.member.findMany({
            where: { parentUnionId: { in: unionIds } },
            select: { id: true, generation: true },
          });

          for (const desc of descendants) {
            if (visited.has(desc.id)) continue;
            visited.add(desc.id);

            const adjustedGen = Math.max(0, desc.generation + generationDelta);
            await tx.member.update({
              where: { id: desc.id },
              data: { generation: adjustedGen },
            });
            cascadedCount += 1;
            queue.push(desc.id);
          }
        }
      }

      await tx.auditLog.create({
        data: {
          action: "MEMBER_BRANCH_REASSIGNED",
          entityType: "Member",
          entityId: member.id,
          details: `Moved ${member.fullName} from union ${member.parentUnionId ?? "none"} to union ${targetUnion.id} (Gen ${nextGeneration}, cascaded ${cascadedCount} descendants)`,
          actorId: actor.id,
        },
      });

      return { member: movedMember, cascadedCount };
    });

    revalidatePath("/tree");
    revalidatePath("/members");
    revalidatePath("/elder-desk");

    return {
      ok: true as const,
      member: result.member,
      cascadedCount: result.cascadedCount,
    };
  } catch (error) {
    console.error("Failed to reassign member branch:", error);
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Could not reassign member branch.",
    };
  }
}

export async function updateFamilyMemberProfile(
  rawInput: z.infer<typeof UpdateMemberProfileSchema>
) {
  const sessionActor = await requireApprovedMember();
  if (sessionActor.role !== "ADMIN" && sessionActor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only Elders and Admins can edit member details.",
    };
  }

  const parsed = UpdateMemberProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid member update data.",
    };
  }

  const actor = await prisma.user.findFirst({
    where: { OR: [{ id: sessionActor.id }, { memberId: sessionActor.id }] },
    select: { id: true },
  });
  if (!actor) {
    return { ok: false as const, error: "Session user not found." };
  }

  const { memberId, fullName, birthYear, nickname, isLiving } = parsed.data;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.member.findUnique({ where: { id: memberId } });
      if (!existing) {
        throw new Error("Member record not found.");
      }

      const saved = await tx.member.update({
        where: { id: memberId },
        data: {
          fullName,
          ...(birthYear !== undefined ? { birthYear } : {}),
          ...(nickname !== undefined ? { nickname: nickname || null } : {}),
          ...(isLiving !== undefined ? { isLiving } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          action: "MEMBER_PROFILE_UPDATED",
          entityType: "Member",
          entityId: saved.id,
          details: `Updated member "${existing.fullName}" -> "${saved.fullName}", birthYear: ${saved.birthYear ?? "none"}`,
          actorId: actor.id,
        },
      });

      return saved;
    });

    revalidatePath("/members");
    revalidatePath("/tree");
    revalidatePath("/elder-desk");

    return { ok: true as const, member: updated };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Failed to update member.",
    };
  }
}