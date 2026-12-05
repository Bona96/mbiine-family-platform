"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Save, Trash2, X } from "lucide-react";
import { deleteFamilyMember, updateFamilyMember } from "@/actions/members";

export interface EditableMemberDto {
  id: string;
  fullName: string;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  isLiving: boolean;
  isRootAncestor: boolean;
  generation: number;
  branchOrder: number;
  bio: string | null;
  verifiedByElder: boolean;
}

export function MemberManagerCard({
  member,
  canManage,
}: {
  member: EditableMemberDto;
  canManage: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState(member.fullName);
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER" | "">(
    member.gender ?? ""
  );
  const [generation, setGeneration] = useState(String(member.generation));
  const [branchOrder, setBranchOrder] = useState(String(member.branchOrder));
  const [isLiving, setIsLiving] = useState(member.isLiving);
  const [verifiedByElder, setVerifiedByElder] = useState(member.verifiedByElder);
  const [bio, setBio] = useState(member.bio ?? "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateFamilyMember({
        memberId: member.id,
        fullName,
        gender: gender === "" ? undefined : gender,
        generation: Number(generation || 0),
        branchOrder: Number(branchOrder || 1),
        isLiving,
        verifiedByElder,
        bio,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setIsEditing(false);
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete member "${member.fullName}"? This cannot be undone.`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteFamilyMember(member.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      router.refresh();
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-4 shadow-xs dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-mbiine-white">
            {member.fullName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gen {member.generation} • Branch {member.branchOrder} •{" "}
            {member.isLiving ? "Living" : "Passed"}
            {member.verifiedByElder ? " • Elder Verified" : ""}
          </p>
          {member.isLiving ? (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              Living
            </span>
          ) : (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Deceased
            </span>
          )}
          {member.bio && !isEditing && (
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
              {member.bio}
            </p>
          )}
        </div>

        {canManage && !isEditing && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-mbiine-cyan dark:border-white/15 dark:text-slate-200"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
            {!member.isRootAncestor && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {canManage && isEditing && (
        <form onSubmit={handleSave} className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-white/10">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium">Gender</label>
              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value as "MALE" | "FEMALE" | "OTHER" | "")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
              >
                <option value="">Unspecified</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium">Generation</label>
              <input
                type="number"
                min={0}
                max={20}
                value={generation}
                onChange={(e) => setGeneration(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium">Branch Order</label>
              <input
                type="number"
                min={1}
                max={200}
                value={branchOrder}
                onChange={(e) => setBranchOrder(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium">Notes / Bio</label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Role, family branch, or notes"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isLiving}
                onChange={(e) => setIsLiving(e.target.checked)}
              />
              Living member
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={verifiedByElder}
                onChange={(e) => setVerifiedByElder(e.target.checked)}
              />
              Verified by Elder
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-white/15"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-mbiine-cyan px-3 py-1.5 text-xs font-semibold text-slate-950"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
}