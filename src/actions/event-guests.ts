"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { GuestListEntry } from "@/lib/event-guest-list";

const RegisterEventGuestSchema = z.object({
  guestName: z.string().trim().min(2, "Guest name is required").max(120),
  phoneWhatsapp: z.string().trim().max(32).optional().nullable(),
  status: z.enum(["GOING", "MAYBE", "NOT_GOING"]).default("GOING"),
  guestCount: z.coerce.number().int().min(0).max(100).default(0),
  companionNote: z.string().trim().max(200).optional().nullable(),
});

export type RegisterEventGuestInput = z.infer<typeof RegisterEventGuestSchema>;

function encodeRsvpNote(guestName: string, companionNote?: string | null): string {
  const cleanNote = companionNote?.trim() ?? "";
  return JSON.stringify({ guestName: guestName.trim(), companionNote: cleanNote });
}

function decodeRsvpEntry(rsvp: {
  id: string;
  status: "GOING" | "MAYBE" | "NOT_GOING";
  guestCount: number;
  note: string | null;
  user: {
    id: string;
    phoneWhatsapp: string | null;
    member: { fullName: string } | null;
  };
}): GuestListEntry {
  const fallbackName = rsvp.user.member?.fullName || "Family Guest";

  if (rsvp.note) {
    try {
      const parsed = JSON.parse(rsvp.note) as {
        guestName?: string;
        companionNote?: string;
      };
      if (parsed && typeof parsed === "object" && "guestName" in parsed) {
        return {
          id: rsvp.id,
          displayName: parsed.guestName?.trim() || fallbackName,
          companionNote: parsed.companionNote?.trim() || null,
          guestCount: rsvp.guestCount,
          status: rsvp.status,
        };
      }
    } catch {
      // Plain text note fallback
      return {
        id: rsvp.id,
        displayName: fallbackName,
        companionNote: rsvp.note,
        guestCount: rsvp.guestCount,
        status: rsvp.status,
      };
    }
  }

  return {
    id: rsvp.id,
    displayName: fallbackName,
    companionNote: null,
    guestCount: rsvp.guestCount,
    status: rsvp.status,
  };
}

export async function getEventGuestList(eventId: string): Promise<GuestListEntry[]> {
  const rsvps = await prisma.eventRsvp.findMany({
    where: { eventId },
    orderBy: { updatedAt: "asc" },
    include: {
      user: {
        select: {
          id: true,
          phoneWhatsapp: true,
          member: { select: { fullName: true } },
        },
      },
    },
  });

  return rsvps.map(decodeRsvpEntry);
}

export async function registerEventGuest(
  eventId: string,
  rawInput: RegisterEventGuestInput
) {
  const parsed = RegisterEventGuestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid guest registration details",
    };
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) {
    return { ok: false as const, error: "Event not found" };
  }

  const session = await auth();
  const input = parsed.data;
  const serializedNote = encodeRsvpNote(input.guestName, input.companionNote);

  try {
    let targetUserId = session?.user?.id ?? null;

    if (targetUserId) {
      const existingUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, memberId: true },
      });
      if (!existingUser) {
        targetUserId = null;
      } else if (existingUser.memberId) {
        await prisma.member.update({
          where: { id: existingUser.memberId },
          data: { fullName: input.guestName },
        });
      }
    }

    if (!targetUserId) {
      const cleanPhone = input.phoneWhatsapp?.trim() || null;

      if (cleanPhone) {
        const matchedByPhone = await prisma.user.findUnique({
          where: { phoneWhatsapp: cleanPhone },
          select: { id: true, memberId: true },
        });
        if (matchedByPhone) {
          targetUserId = matchedByPhone.id;
        }
      }

      if (!targetUserId) {
        const createdGuestUser = await prisma.user.create({
          data: {
            phoneWhatsapp: cleanPhone,
            preferredChannel: "WHATSAPP",
            status: "PENDING",
            role: "MEMBER",
            mustChangePassword: true,
            member: {
              create: {
                fullName: input.guestName,
                isLiving: true,
                verifiedByElder: false,
              },
            },
          },
          select: { id: true },
        });
        targetUserId = createdGuestUser.id;
      }
    }

    const rsvp = await prisma.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId: targetUserId,
        },
      },
      update: {
        status: input.status,
        guestCount: input.guestCount,
        note: serializedNote,
      },
      create: {
        eventId,
        userId: targetUserId,
        status: input.status,
        guestCount: input.guestCount,
        note: serializedNote,
      },
    });

    revalidatePath(`/events/${eventId}`);
    revalidatePath(`/share/events/${eventId}`);

    return { ok: true as const, rsvpId: rsvp.id };
  } catch (error) {
    console.error("Failed to register event guest:", error);
    return {
      ok: false as const,
      error: "Could not save guest registration. Please try again.",
    };
  }
}