"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendJoinRequestReceivedEmail } from "@/lib/email";

const JoinRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, "Your full name is required"),
    email: z
      .string()
      .trim()
      .email("Enter a valid email")
      .optional()
      .or(z.literal("")),
    phoneWhatsapp: z
      .string()
      .trim()
      .min(7, "Enter a valid WhatsApp number")
      .optional()
      .or(z.literal("")),
    preferredChannel: z.enum(["EMAIL", "WHATSAPP"]).default("WHATSAPP"),
    relationshipNote: z
      .string()
      .trim()
      .min(3, "Tell us briefly who you are related to in the Mbiine family")
      .max(400),
  })
  .refine((data) => Boolean(data.email || data.phoneWhatsapp), {
    message: "Provide at least an email address or WhatsApp number.",
  });

export type JoinRequestInput = z.infer<typeof JoinRequestSchema>;

export async function submitJoinRequest(rawInput: JoinRequestInput) {
  const parsed = JoinRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
    };
  }

  const data = parsed.data;
  const emailValue = data.email ? data.email.toLowerCase() : null;
  const whatsappValue = data.phoneWhatsapp ? data.phoneWhatsapp : null;

  if (data.preferredChannel === "EMAIL" && !emailValue) {
    return {
      ok: false as const,
      error: "Please enter an email address since Email is selected.",
    };
  }

  if (data.preferredChannel === "WHATSAPP" && !whatsappValue) {
    return {
      ok: false as const,
      error: "Please enter a WhatsApp number since WhatsApp is selected.",
    };
  }

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          ...(emailValue ? [{ email: emailValue }] : []),
          ...(whatsappValue ? [{ phoneWhatsapp: whatsappValue }] : []),
        ],
      },
    });

    if (existing) {
      return {
        ok: false as const,
        error:
          "A request or account with that email or WhatsApp number already exists.",
      };
    }

    await prisma.$transaction(async (tx) => {
      const draftMember = await tx.member.create({
        data: {
          fullName: data.fullName,
          isLiving: true,
          isRootAncestor: false,
          generation: 1,
          verifiedByElder: false,
          bio: `Join note: ${data.relationshipNote}`,
        },
      });

      await tx.user.create({
        data: {
          email: emailValue,
          phoneWhatsapp: whatsappValue,
          preferredChannel: data.preferredChannel,
          role: "MEMBER",
          status: "PENDING",
          mustChangePassword: true,
          memberId: draftMember.id,
        },
      });
    });

    let emailWarning = false;
    if (emailValue) {
      try {
        await sendJoinRequestReceivedEmail({
          to: emailValue,
          fullName: data.fullName,
        });
      } catch (emailError) {
        console.error("Failed to send join request email:", emailError);
        emailWarning = true;
      }
    }

    revalidatePath("/elder-desk");

    return {
      ok: true as const,
      message: emailWarning
        ? "Request received! (Confirmation email could not be sent right now, but an Elder or Admin will still review your request.)"
        : data.preferredChannel === "WHATSAPP"
          ? "Request received! An Elder or Admin will verify your family tie and send your password via WhatsApp."
          : "Request received! An Elder or Admin will verify your family tie and send your password via email.",
    };
  } catch (error) {
    console.error("Join request error:", error);
    return {
      ok: false as const,
      error: "Could not submit your join request. Please try again.",
    };
  }
}