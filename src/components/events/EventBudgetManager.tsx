"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import {
  deleteBudgetCategory,
  deleteBudgetSubItem,
  deleteFamilyEvent,
  saveBudgetCategory,
  saveBudgetSubItem,
  saveFamilyEvent,
} from "@/actions/event-admin";
import { ManagedBudgetCategoryDto, ManagedBudgetItemDto, ManagedEventDto } from "@/types/events";

export function EventBudgetManager({
  events,
  initialSelectedEventId,
}: {
  events: ManagedEventDto[];
  initialSelectedEventId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialSelectedEventId ?? events[0]?.id ?? "NEW"
  );
  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  // Event form state
  const [title, setTitle] = useState(activeEvent?.title ?? "");
  const [eventDateIso, setEventDateIso] = useState(
    activeEvent?.eventDateIso ?? "2026-12-23T10:00"
  );
  const [location, setLocation] = useState(activeEvent?.location ?? "Mbiine Family Home");
  const [description, setDescription] = useState(activeEvent?.description ?? "");
  const [footerNote, setFooterNote] = useState(
    activeEvent?.footerNote ?? "Comments, suggestions and contributions are highly encouraged."
  );
  const [isFeatured, setIsFeatured] = useState(activeEvent?.isFeatured ?? true);

  // Category creation / editing state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catAmount, setCatAmount] = useState("");
  const [catNotes, setCatNotes] = useState("");

  // Expanded categories & sub-item creation/editing
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [activeSubFormCatId, setActiveSubFormCatId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemQty, setItemQty] = useState("");
  const [itemAmount, setItemAmount] = useState("");
  const [itemBundled, setItemBundled] = useState(false);
  const [itemTbd, setItemTbd] = useState(false);

  const selectEvent = (nextId: string) => {
    setSelectedEventId(nextId);
    setEditingCategoryId(null);
    setActiveSubFormCatId(null);
    setEditingItemId(null);

    const found = events.find((e) => e.id === nextId);
    if (found) {
      setTitle(found.title);
      setEventDateIso(found.eventDateIso);
      setLocation(found.location ?? "");
      setDescription(found.description ?? "");
      setFooterNote(found.footerNote ?? "");
      setIsFeatured(found.isFeatured);
    } else {
      setTitle("");
      setEventDateIso("");
      setLocation("Mbiine Family Home");
      setDescription("");
      setFooterNote("Comments, suggestions and contributions are highly encouraged.");
      setIsFeatured(false);
    }
  };

  const grandTotalUgx = useMemo(() => {
    if (!activeEvent) return 0;
    return activeEvent.categories.reduce((sum, cat) => sum + cat.allocatedAmount, 0);
  }, [activeEvent]);

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveFamilyEvent({
        id: activeEvent?.id,
        title,
        eventDate: eventDateIso,
        location,
        description,
        footerNote,
        currency: "UGX",
        isFeatured,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setSelectedEventId(res.eventId);
      router.refresh();
    });
  };

  const handleDeleteEvent = () => {
    if (!activeEvent) return;
    if (!window.confirm(`Delete "${activeEvent.title}" and all its budget categories?`)) return;

    startTransition(async () => {
      const res = await deleteFamilyEvent(activeEvent.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      selectEvent("NEW");
      router.refresh();
    });
  };

  const startEditCategory = (cat: ManagedBudgetCategoryDto) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatAmount(String(cat.allocatedAmount));
    setCatNotes(cat.notes ?? "");
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName("");
    setCatAmount("");
    setCatNotes("");
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;

    startTransition(async () => {
      const res = await saveBudgetCategory({
        id: editingCategoryId ?? undefined,
        eventId: activeEvent.id,
        name: catName,
        allocatedAmount: Number(catAmount || 0),
        sortOrder: editingCategoryId
          ? activeEvent.categories.find((c) => c.id === editingCategoryId)?.sortOrder ?? 0
          : activeEvent.categories.length + 1,
        notes: catNotes,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      resetCategoryForm();
      router.refresh();
    });
  };

  const handleDeleteCategory = (cat: ManagedBudgetCategoryDto) => {
    if (!window.confirm(`Delete category "${cat.name}" and all sub-items inside it?`)) return;
    startTransition(async () => {
      const res = await deleteBudgetCategory(cat.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  const openSubItemForm = (categoryId: string, item?: ManagedBudgetItemDto) => {
    setExpandedCats((prev) => ({ ...prev, [categoryId]: true }));
    setActiveSubFormCatId(categoryId);

    if (item) {
      setEditingItemId(item.id);
      setItemName(item.name);
      setItemQty(item.quantityNote ?? "");
      setItemAmount(String(item.estimatedAmount));
      setItemBundled(item.isBundledInCategory);
      setItemTbd(item.isPriceTbd);
    } else {
      setEditingItemId(null);
      setItemName("");
      setItemQty("");
      setItemAmount("");
      setItemBundled(false);
      setItemTbd(false);
    }
  };

  const handleSaveSubItem = (e: React.FormEvent, categoryId: string) => {
    e.preventDefault();
    const category = activeEvent?.categories.find((c) => c.id === categoryId);

    startTransition(async () => {
      const res = await saveBudgetSubItem({
        id: editingItemId ?? undefined,
        categoryId,
        name: itemName,
        quantityNote: itemQty,
        estimatedAmount: Number(itemAmount || 0),
        isBundledInCategory: itemBundled,
        isPriceTbd: itemTbd,
        sortOrder: editingItemId
          ? category?.items.find((i) => i.id === editingItemId)?.sortOrder ?? 0
          : (category?.items.length ?? 0) + 1,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setActiveSubFormCatId(null);
      setEditingItemId(null);
      router.refresh();
    });
  };

  const handleDeleteSubItem = (item: ManagedBudgetItemDto) => {
    if (!window.confirm(`Remove sub-item "${item.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteBudgetSubItem(item.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      {/* Event Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-mbiine-white p-4 dark:border-white/10 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => selectEvent(ev.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedEventId === ev.id
                  ? "bg-mbiine-cyan text-slate-950"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {ev.isFeatured && <Star className="h-3.5 w-3.5 fill-current" />}
              {ev.title}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => selectEvent("NEW")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-mbiine-gold/60 bg-mbiine-gold/15 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-mbiine-gold/25 dark:text-mbiine-gold"
        >
          <CalendarPlus className="h-4 w-4" />
          New Family Event
        </button>
      </div>

      {/* Event Details Form (Create / Update / Delete) */}
      <form
        onSubmit={handleSaveEvent}
        className="rounded-2xl border border-slate-200 bg-mbiine-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-mbiine-white">
              {activeEvent ? `Edit Event: ${activeEvent.title}` : "Register New Family Event"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure event date, venue, poster note, and whether it appears as the featured gathering.
            </p>
          </div>

          {activeEvent && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleDeleteEvent}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Event
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Event Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Mbiine Family Get-Together"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={eventDateIso}
              onChange={(e) => setEventDateIso(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Location / Venue
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Mbiine Family Home"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Poster Footer / Point to Note
            </label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              placeholder="Comments, suggestions and contributions are highly encouraged."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div className="flex items-end">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-mbiine-cyan"
              />
              Set as Featured Dashboard Event
            </label>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-mbiine-cyan px-4 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {activeEvent ? "Update Event Details" : "Create Event"}
          </button>
        </div>
      </form>

      {/* Budget Categories & Sub-Items Section */}
      {activeEvent && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mbiine-gold/40 bg-mbiine-white px-5 py-4 dark:border-mbiine-gold/30 dark:bg-slate-900">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-mbiine-white">
                Tentative Budget Categories ({activeEvent.categories.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Each category holds its poster budget allocation and detailed sub-items underneath.
              </p>
            </div>
            <div className="rounded-xl bg-mbiine-gold/20 px-4 py-2 text-right">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-mbiine-gold">
                Total Tentative Budget
              </span>
              <span className="text-base font-extrabold text-slate-900 dark:text-mbiine-white">
                {grandTotalUgx.toLocaleString()} UGX
              </span>
            </div>
          </div>

          {/* Add / Edit Category Form */}
          <form
            onSubmit={handleSaveCategory}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-mbiine-white p-4 dark:border-white/10 dark:bg-slate-900 sm:grid-cols-4"
          >
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category (e.g. Food (including Catering))"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
            <input
              type="number"
              required
              min={0}
              step={1000}
              value={catAmount}
              onChange={(e) => setCatAmount(e.target.value)}
              placeholder="Category Budget (UGX)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
            <input
              type="text"
              value={catNotes}
              onChange={(e) => setCatNotes(e.target.value)}
              placeholder="Optional note (e.g. Includes catering labor)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-mbiine-cyan px-3 py-2 text-xs font-semibold text-slate-950"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                {editingCategoryId ? "Update Category" : "Add Category"}
              </button>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs dark:border-white/15"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Category Cards with Sub-Items */}
          <div className="space-y-3">
            {activeEvent.categories.map((cat) => {
              const isOpen = expandedCats[cat.id] ?? true;
              const itemizedSum = cat.items.reduce(
                (s, i) => s + (i.isBundledInCategory || i.isPriceTbd ? 0 : i.estimatedAmount),
                0
              );

              return (
                <div
                  key={cat.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-mbiine-white dark:border-white/10 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 px-4 py-3 dark:bg-slate-950/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCats((prev) => ({ ...prev, [cat.id]: !isOpen }))
                      }
                      className="flex items-center gap-2 text-left"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-mbiine-cyan" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      )}
                      <div>
                        <span className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
                          {cat.name}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                          ({cat.items.length} sub-items • itemized:{" "}
                          {itemizedSum.toLocaleString()} UGX)
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-mbiine-cyan/15 px-3 py-1 text-xs font-extrabold text-cyan-800 dark:text-mbiine-cyan">
                        {cat.allocatedAmount.toLocaleString()} UGX
                      </span>

                      <button
                        type="button"
                        onClick={() => openSubItemForm(cat.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-white/10"
                      >
                        <Plus className="h-3 w-3" />
                        Sub-item
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditCategory(cat)}
                        title="Edit category"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        title="Delete category"
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="divide-y divide-slate-100 px-4 py-2 dark:divide-white/5">
                      {cat.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {item.name}
                            </span>
                            {item.quantityNote && (
                              <span className="ml-2 text-slate-500 dark:text-slate-400">
                                — {item.quantityNote}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {item.isBundledInCategory
                                ? "Included in category total"
                                : item.isPriceTbd
                                  ? "TBD"
                                  : `${item.estimatedAmount.toLocaleString()} UGX`}
                            </span>

                            <button
                              type="button"
                              onClick={() => openSubItemForm(cat.id, item)}
                              className="text-slate-400 hover:text-mbiine-cyan"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubItem(item)}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {activeSubFormCatId === cat.id && (
                        <form
                          onSubmit={(e) => handleSaveSubItem(e, cat.id)}
                          className="my-2 grid gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-950 sm:grid-cols-5"
                        >
                          <input
                            type="text"
                            required
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            placeholder="Sub-item (e.g. Bananas)"
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-900"
                          />
                          <input
                            type="text"
                            value={itemQty}
                            onChange={(e) => setItemQty(e.target.value)}
                            placeholder="Qty (e.g. 10 bunches)"
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-900"
                          />
                          <input
                            type="number"
                            min={0}
                            step={500}
                            disabled={itemBundled || itemTbd}
                            value={itemAmount}
                            onChange={(e) => setItemAmount(e.target.value)}
                            placeholder="Cost (UGX)"
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:opacity-40 dark:border-white/15 dark:bg-slate-900"
                          />
                          <div className="flex flex-col justify-center gap-1 text-[11px]">
                            <label className="inline-flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={itemBundled}
                                onChange={(e) => {
                                  setItemBundled(e.target.checked);
                                  if (e.target.checked) setItemTbd(false);
                                }}
                              />
                              Bundled in category
                            </label>
                            <label className="inline-flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={itemTbd}
                                onChange={(e) => {
                                  setItemTbd(e.target.checked);
                                  if (e.target.checked) setItemBundled(false);
                                }}
                              />
                              Quote TBD
                            </label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="submit"
                              disabled={isPending}
                              className="flex-1 rounded-lg bg-mbiine-cyan px-2.5 py-1.5 text-xs font-semibold text-slate-950"
                            >
                              {editingItemId ? "Save" : "Add"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSubFormCatId(null);
                                setEditingItemId(null);
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs dark:border-white/15"
                            >
                              ✕
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}