"use client";

import React, { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Pencil, X } from "lucide-react";
import { updateFamilyMemberProfile } from "@/actions/family-tree";
import { TreeMemberInput } from "@/lib/tree-3d-layout";

interface EditMemberProfileFormProps {
  member: TreeMemberInput;
  onCancel: () => void;
  onMemberUpdated: (updated: {
    id: string;
    fullName: string;
    birthYear: number | null;
    isLiving: boolean;
  }) => void;
}

export function EditMemberProfileForm({
  member,
  onCancel,
  onMemberUpdated,
}: EditMemberProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState(member.fullName);
  const [birthYear, setBirthYear] = useState(
    member.birthYear != null ? String(member.birthYear) : ""
  );
  const [isLiving, setIsLiving] = useState(member.isLiving);

  useEffect(() => {
    setFullName(member.fullName);
    setBirthYear(member.birthYear != null ? String(member.birthYear) : "");
    setIsLiving(member.isLiving);
  }, [member]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      toast.error("Please enter a valid full name.");
      return;
    }

    const parsedYear =
      birthYear.trim() === "" ? null : Number.parseInt(birthYear.trim(), 10);

    if (
      parsedYear !== null &&
      (Number.isNaN(parsedYear) || parsedYear < 1800 || parsedYear > 2026)
    ) {
      toast.error("Birth year must be between 1800 and 2026.");
      return;
    }

    startTransition(async () => {
      const res = await updateFamilyMemberProfile({
        memberId: member.id,
        fullName: trimmedName,
        birthYear: parsedYear,
        isLiving,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(`Updated ${res.member.fullName}`);
      onMemberUpdated({
        id: res.member.id,
        fullName: res.member.fullName,
        birthYear: res.member.birthYear ?? null,
        isLiving: res.member.isLiving,
      });
      onCancel();
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-3 rounded-xl border border-cyan-400/30 bg-slate-900/95 p-3.5 text-white"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <Pencil className="h-3.5 w-3.5" />
          Edit Member Details
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close edit form"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-slate-300">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            maxLength={120}
            className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">
            Birth Year
          </label>
          <input
            type="number"
            inputMode="numeric"
            placeholder="e.g. 1984"
            min={1800}
            max={2026}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={isLiving}
            onChange={(e) => setIsLiving(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-white/20 bg-slate-950 text-cyan-500"
          />
          Living family member
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {isPending ? "Saving..." : "Save Details"}
          </button>
        </div>
      </div>
    </form>
  );
}