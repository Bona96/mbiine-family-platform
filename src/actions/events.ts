"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

const RsvpSchema = z.object({
  eventId: z.string().min(1),
  status: z.enum(["GOING", "MAYBE", "NOT_GOING"]),
  guestCount: z.coerce.number().int().min(0).max(25).default(0),
  note: z.string().trim().max(250).optional(),
});

const ContributionSchema = z.object({
  eventId: z.string().min(1),
  amount: z.coerce.number().int().positive("Enter an amount greater than 0"),
  status: z.enum(["PLEDGED", "CONFIRMED"]).default("PLEDGED"),
  paymentMethod: z.string().trim().max(60).optional(),
  referenceCode: z.string().trim().max(80).optional(),
  note: z.string().trim().max(250).optional(),
});

export async function saveEventRsvp(rawInput: {
  eventId: string;
  status: "GOING" | "MAYBE" | "NOT_GOING";
  guestCount?: number;
  note?: string;
}) {
  const user = await requireApprovedMember();
  const parsed = RsvpSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid RSVP details.",
    };
  }

  const { eventId, status, guestCount, note } = parsed.data;

  await prisma.eventRsvp.upsert({
    where: {
      eventId_userId: {
        eventId,
        userId: user.id,
      },
    },
    update: {
      status,
      guestCount,
      note: note || null,
    },
    create: {
      eventId,
      userId: user.id,
      status,
      guestCount,
      note: note || null,
    },
  });

  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");

  return { ok: true as const, message: "RSVP updated." };
}

export async function recordEventContribution(rawInput: {
  eventId: string;
  amount: number;
  status?: "PLEDGED" | "CONFIRMED";
  paymentMethod?: string;
  referenceCode?: string;
  note?: string;
}) {
  const user = await requireApprovedMember();
  const parsed = ContributionSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid contribution details.",
    };
  }

  const { eventId, amount, status, paymentMethod, referenceCode, note } =
    parsed.data;

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    return { ok: false as const, error: "Event not found." };
  }

  await prisma.$transaction(async (tx) => {
    const created = await tx.contribution.create({
      data: {
        eventId,
        userId: user.id,
        amount: BigInt(amount),
        currency: event.currency,
        status,
        paymentMethod: paymentMethod || null,
        referenceCode: referenceCode || null,
        note: note || null,
      },
    });

    await tx.auditLog.create({
      data: {
        action: "EVENT_CONTRIBUTION_RECORDED",
        entityType: "Contribution",
        entityId: created.id,
        details: `Recorded ${event.currency} ${amount.toLocaleString()} (${status}) for ${event.title}`,
        actorId: user.id,
      },
    });
  });

  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");

  return {
    ok: true as const,
    message: `${event.currency} ${amount.toLocaleString()} ${status.toLowerCase()} for ${event.title}.`,
  };
}