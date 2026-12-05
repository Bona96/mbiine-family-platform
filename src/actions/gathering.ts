"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

const RsvpSchema = z.object({
  eventId: z.string().min(1),
  status: z.enum(["GOING", "MAYBE", "NOT_GOING"]),
  headcount: z.coerce.number().int().min(1).max(50),
  note: z.string().max(300).optional(),
});

const ContributionSchema = z.object({
  eventId: z.string().min(1),
  amount: z.coerce.number().int().positive().max(100_000_000),
  category: z.string().min(1).max(60),
  method: z.enum(["MOBILE_MONEY", "CASH", "BANK_TRANSFER"]),
  referenceNote: z.string().max(200).optional(),
});

const UpdateBudgetItemPriceSchema = z.object({
  itemId: z.string().min(1),
  estimatedCostUgx: z.coerce.number().int().min(0).max(100_000_000),
  isTbd: z.boolean(),
});

export async function upsertGatheringRsvp(rawInput: {
  eventId: string;
  status: "GOING" | "MAYBE" | "NOT_GOING";
  headcount: number;
  note?: string;
}) {
  const actor = await requireApprovedMember();
  const parsed = RsvpSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false as const, error: "Please check your RSVP details." };
  }

  const { eventId, status, headcount, note } = parsed.data;

  try {
    await prisma.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId: actor.id,
        },
      },
      update: {
        status,
        guestCount: headcount,
        note: note?.trim() || null,
      },
      create: {
        eventId,
        userId: actor.id,
        status,
        guestCount: headcount,
        note: note?.trim() || null,
      },
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");

    return {
      ok: true as const,
      message: "Your RSVP for December 23 has been saved.",
    };
  } catch (error) {
    console.error("Failed to save RSVP:", error);
    return { ok: false as const, error: "Could not save your RSVP right now." };
  }
}

export async function logGatheringContribution(rawInput: {
  eventId: string;
  amount: number;
  category: string;
  method: "MOBILE_MONEY" | "CASH" | "BANK_TRANSFER";
  referenceNote?: string;
}) {
  const actor = await requireApprovedMember();
  const parsed = ContributionSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false as const,
      error: "Enter a valid UGX amount and category.",
    };
  }

  const { eventId, amount, category, method, referenceNote } = parsed.data;
  const trimmedRef = referenceNote?.trim() || null;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.contribution.create({
        data: {
          eventId,
          userId: actor.id,
          amount: BigInt(amount),
          currency: "UGX",
          paymentMethod: method,
          referenceCode: trimmedRef,
          note: category,
          status: "PLEDGED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CONTRIBUTION_LOGGED",
          entityType: "Contribution",
          entityId: eventId,
          details: `Logged UGX ${amount.toLocaleString()} (${category}, ${method})`,
          actorId: actor.id,
        },
      });
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");

    return {
      ok: true as const,
      message: `Logged UGX ${amount.toLocaleString()} under ${category}.`,
    };
  } catch (error) {
    console.error("Failed to log contribution:", error);
    return {
      ok: false as const,
      error: "Could not record your contribution.",
    };
  }
}

export async function updateGatheringBudgetItem(rawInput: {
  itemId: string;
  estimatedCostUgx: number;
  isTbd: boolean;
}) {
  const actor = await requireApprovedMember();
  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only an Elder or Admin can update budget prices or TBD status.",
    };
  }

  const parsed = UpdateBudgetItemPriceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid budget item price." };
  }

  const nextCost = parsed.data.isTbd ? 0 : parsed.data.estimatedCostUgx;

  try {
    await prisma.budgetItem.update({
      where: { id: parsed.data.itemId },
      data: {
        estimatedAmount: BigInt(nextCost),
        isPriceTbd: parsed.data.isTbd,
      },
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");

    return { ok: true as const, message: "Budget item updated." };
  } catch (error) {
    console.error("Failed to update budget item:", error);
    return { ok: false as const, error: "Could not update budget item." };
  }
}

export async function confirmGatheringContribution(contributionId: string) {
  const actor = await requireApprovedMember();
  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    return {
      ok: false as const,
      error: "Only an Elder or Admin can confirm pledged contributions.",
    };
  }

  if (!contributionId || typeof contributionId !== "string") {
    return { ok: false as const, error: "Invalid contribution ID." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.contribution.update({
        where: { id: contributionId },
        data: { status: "CONFIRMED" },
      });

      await tx.auditLog.create({
        data: {
          action: "CONTRIBUTION_CONFIRMED",
          entityType: "Contribution",
          entityId: contributionId,
          details: `Confirmed contribution ${contributionId} (${updated.amount.toString()} ${updated.currency})`,
          actorId: actor.id,
        },
      });
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");

    return {
      ok: true as const,
      message: "Contribution marked as CONFIRMED.",
    };
  } catch (error) {
    console.error("Failed to confirm contribution:", error);
    return {
      ok: false as const,
      error: "Could not confirm this contribution.",
    };
  }
}