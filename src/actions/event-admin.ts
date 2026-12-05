"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";

async function requireEventManager() {
  const actor = await requireApprovedMember();
  if (actor.role !== "ADMIN" && actor.role !== "ELDER") {
    throw new Error("Only Admins and Elders can manage events and budgets.");
  }
  return actor;
}

const EventUpsertSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, "Event title is required").max(140),
  description: z.string().max(600).optional(),
  footerNote: z.string().max(300).optional(),
  eventDate: z.string().min(1, "Event date is required"),
  location: z.string().max(160).optional(),
  currency: z.string().default("UGX"),
  isFeatured: z.boolean().default(false),
});

const CategoryUpsertSchema = z.object({
  id: z.string().optional(),
  eventId: z.string().min(1),
  name: z.string().min(1, "Category name is required").max(100),
  allocatedAmount: z.coerce.number().int().min(0).max(1_000_000_000),
  sortOrder: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(300).optional(),
});

const ItemUpsertSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  name: z.string().min(1, "Item name is required").max(120),
  quantityNote: z.string().max(120).optional(),
  estimatedAmount: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  isBundledInCategory: z.boolean().default(false),
  isPriceTbd: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

async function writeAuditLogSafely(params: {
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  actorId: string;
}) {
  try {
    await prisma.auditLog.create({ data: params });
  } catch (auditErr) {
    console.warn("Audit log write skipped:", auditErr);
  }
}

// ─── EVENT CRUD ──────────────────────────────────────────────────────────────

export async function saveFamilyEvent(rawInput: z.infer<typeof EventUpsertSchema>) {
  try {
    const actor = await requireEventManager();
    const parsed = EventUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid event data.",
      };
    }

    const {
      id,
      title,
      description,
      footerNote,
      eventDate,
      location,
      currency,
      isFeatured,
    } = parsed.data;
    const parsedDate = new Date(eventDate);

    if (isFeatured) {
      await prisma.event.updateMany({
        where: id ? { id: { not: id } } : {},
        data: { isFeatured: false },
      });
    }

    const record = id
      ? await prisma.event.update({
          where: { id },
          data: {
            title: title.trim(),
            description: description?.trim() || null,
            footerNote: footerNote?.trim() || null,
            eventDate: parsedDate,
            location: location?.trim() || null,
            currency,
            isFeatured,
          },
        })
      : await prisma.event.create({
          data: {
            title: title.trim(),
            description: description?.trim() || null,
            footerNote:
              footerNote?.trim() ||
              "Comments, suggestions and contributions are highly encouraged.",
            eventDate: parsedDate,
            location: location?.trim() || null,
            currency,
            isFeatured,
          },
        });

    await writeAuditLogSafely({
      action: id ? "EVENT_UPDATED" : "EVENT_CREATED",
      entityType: "Event",
      entityId: record.id,
      details: `${id ? "Updated" : "Created"} event "${record.title}"`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath(`/events/${record.id}`);
    revalidatePath("/dashboard");
    return {
      ok: true as const,
      eventId: record.id,
      message: id ? "Event updated." : "Event created.",
    };
  } catch (err) {
    console.error("saveFamilyEvent error:", err);
    return { ok: false as const, error: "Could not save event." };
  }
}

export async function deleteFamilyEvent(eventId: string) {
  try {
    const actor = await requireEventManager();
    const existing = await prisma.event.delete({ where: { id: eventId } });

    await writeAuditLogSafely({
      action: "EVENT_DELETED",
      entityType: "Event",
      entityId: eventId,
      details: `Deleted event "${existing.title}"`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");
    return { ok: true as const, message: "Event deleted." };
  } catch (err) {
    console.error("deleteFamilyEvent error:", err);
    return { ok: false as const, error: "Could not delete event." };
  }
}

// ─── CATEGORY CRUD ───────────────────────────────────────────────────────────

export async function saveBudgetCategory(rawInput: z.infer<typeof CategoryUpsertSchema>) {
  try {
    const actor = await requireEventManager();
    const parsed = CategoryUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid category.",
      };
    }

    const { id, eventId, name, allocatedAmount, sortOrder, notes } = parsed.data;

    const record = id
      ? await prisma.budgetCategory.update({
          where: { id },
          data: {
            name: name.trim(),
            allocatedAmount: BigInt(allocatedAmount),
            sortOrder,
            notes: notes?.trim() || null,
          },
        })
      : await prisma.budgetCategory.create({
          data: {
            eventId,
            name: name.trim(),
            allocatedAmount: BigInt(allocatedAmount),
            sortOrder,
            notes: notes?.trim() || null,
          },
        });

    await writeAuditLogSafely({
      action: id ? "BUDGET_CATEGORY_UPDATED" : "BUDGET_CATEGORY_CREATED",
      entityType: "BudgetCategory",
      entityId: record.id,
      details: `${record.name}: UGX ${allocatedAmount.toLocaleString()}`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath(`/events/${eventId}`);
    revalidatePath("/dashboard");
    return {
      ok: true as const,
      categoryId: record.id,
      message: "Budget category saved.",
    };
  } catch (err) {
    console.error("saveBudgetCategory error:", err);
    return {
      ok: false as const,
      error: "Could not save budget category (check duplicate name).",
    };
  }
}

export async function deleteBudgetCategory(categoryId: string) {
  try {
    const actor = await requireEventManager();
    const removed = await prisma.budgetCategory.delete({ where: { id: categoryId } });

    await writeAuditLogSafely({
      action: "BUDGET_CATEGORY_DELETED",
      entityType: "BudgetCategory",
      entityId: categoryId,
      details: `Deleted category "${removed.name}"`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath(`/events/${removed.eventId}`);
    revalidatePath("/dashboard");
    return { ok: true as const, message: "Category and its sub-items removed." };
  } catch (err) {
    console.error("deleteBudgetCategory error:", err);
    return { ok: false as const, error: "Could not delete category." };
  }
}

// ─── SUB-ITEM CRUD ───────────────────────────────────────────────────────────

export async function saveBudgetSubItem(rawInput: z.infer<typeof ItemUpsertSchema>) {
  try {
    const actor = await requireEventManager();
    const parsed = ItemUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid sub-item.",
      };
    }

    const {
      id,
      categoryId,
      name,
      quantityNote,
      estimatedAmount,
      isBundledInCategory,
      isPriceTbd,
      sortOrder,
    } = parsed.data;

    const cleanAmount =
      isBundledInCategory || isPriceTbd ? BigInt(0) : BigInt(estimatedAmount);

    const record = id
      ? await prisma.budgetItem.update({
          where: { id },
          data: {
            name: name.trim(),
            quantityNote: quantityNote?.trim() || null,
            estimatedAmount: cleanAmount,
            isBundledInCategory,
            isPriceTbd,
            sortOrder,
          },
        })
      : await prisma.budgetItem.create({
          data: {
            categoryId,
            name: name.trim(),
            quantityNote: quantityNote?.trim() || null,
            estimatedAmount: cleanAmount,
            isBundledInCategory,
            isPriceTbd,
            sortOrder,
          },
        });

    await writeAuditLogSafely({
      action: id ? "BUDGET_ITEM_UPDATED" : "BUDGET_ITEM_CREATED",
      entityType: "BudgetItem",
      entityId: record.id,
      details: `${record.name} (${quantityNote || "no qty"})`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");
    return { ok: true as const, itemId: record.id, message: "Sub-item saved." };
  } catch (err) {
    console.error("saveBudgetSubItem error:", err);
    return { ok: false as const, error: "Could not save sub-item." };
  }
}

export async function deleteBudgetSubItem(itemId: string) {
  try {
    const actor = await requireEventManager();
    const removed = await prisma.budgetItem.delete({ where: { id: itemId } });

    await writeAuditLogSafely({
      action: "BUDGET_ITEM_DELETED",
      entityType: "BudgetItem",
      entityId: itemId,
      details: `Deleted sub-item "${removed.name}"`,
      actorId: actor.id,
    });

    revalidatePath("/events");
    revalidatePath("/dashboard");
    return { ok: true as const, message: "Sub-item deleted." };
  } catch (err) {
    console.error("deleteBudgetSubItem error:", err);
    return { ok: false as const, error: "Could not delete sub-item." };
  }
}