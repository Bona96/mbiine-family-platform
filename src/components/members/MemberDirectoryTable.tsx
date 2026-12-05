"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  HeartPulse,
  Pencil,
  ShieldCheck,
  Skull,
  Trash2,
  X,
} from "lucide-react";
import { deleteFamilyMember, updateFamilyMember } from "@/actions/members";
import { DirectoryMemberDto } from "@/types/family";

export function MemberDirectoryTable({
  members,
  canManage,
}: {
  members: DirectoryMemberDto[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER" | "">("");
  const [generation, setGeneration] = useState("1");
  const [branchOrder, setBranchOrder] = useState("1");
  const [isLiving, setIsLiving] = useState(true);
  const [verifiedByElder, setVerifiedByElder] = useState(false);
  const [bio, setBio] = useState("");

  const startEditing = (member: DirectoryMemberDto) => {
    setEditingId(member.id);
    setFullName(member.fullName);
    setGender(member.gender ?? "");
    setGeneration(String(member.generation));
    setBranchOrder(String(member.branchOrder));
    setIsLiving(member.isLiving);
    setVerifiedByElder(member.verifiedByElder);
    setBio(member.bio ?? "");
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSaveEdit = (e: React.FormEvent, memberId: string) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateFamilyMember({
        memberId,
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
      setEditingId(null);
      router.refresh();
    });
  };

  const handleDelete = (member: DirectoryMemberDto) => {
    if (
      !window.confirm(
        `Delete member "${member.fullName}"? This cannot be undone.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteFamilyMember(member.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      if (editingId === member.id) {
        setEditingId(null);
      }
      router.refresh();
    });
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-mbiine-white shadow-xs dark:border-white/10 dark:bg-slate-900">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-400">
            <th className="px-4 py-3">Member</th>
            <th className="px-4 py-3">Lineage</th>
            <th className="px-4 py-3">Parents / Spouse</th>
            <th className="px-4 py-3">Life Status</th>
            <th className="px-4 py-3">Portal</th>
            {canManage && <th className="px-4 py-3 text-right">Actions</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
          {members.map((m) => {
            const isRowEditing = canManage && editingId === m.id;

            return (
              <tr
                key={m.id}
                className="align-top transition hover:bg-slate-50/80 dark:hover:bg-white/5"
              >
                {/* Member Name / Edit Name & Bio */}
                <td className="px-4 py-3">
                  {isRowEditing ? (
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        aria-label="Full name"
                        className="w-full min-w-[160px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
                      />
                      <input
                        type="text"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Bio or notes"
                        aria-label="Bio or notes"
                        className="w-full min-w-[160px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 dark:border-white/15 dark:bg-slate-950 dark:text-slate-200"
                      />
                    </div>
                  ) : (
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-mbiine-white">
                          {m.fullName}
                        </span>
                        {m.nickname && (
                          <span className="text-mbiine-cyan">
                            “{m.nickname}”
                          </span>
                        )}
                        {m.isRootAncestor && (
                          <span className="rounded-full bg-mbiine-gold/25 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:text-mbiine-gold">
                            Root Ancestor
                          </span>
                        )}
                      </div>
                      {m.birthYear && (
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          Born {m.birthYear}
                        </span>
                      )}
                      {m.bio && (
                        <span className="mt-0.5 block max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
                          {m.bio}
                        </span>
                      )}
                    </div>
                  )}
                </td>

                {/* Lineage / Edit Gen, Branch, Gender */}
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {isRowEditing ? (
                    <div className="flex flex-wrap gap-1.5">
                      <label className="text-[10px] text-slate-500">
                        Gen
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={generation}
                          onChange={(e) => setGeneration(e.target.value)}
                          className="mt-0.5 block w-14 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-slate-950"
                        />
                      </label>
                      <label className="text-[10px] text-slate-500">
                        Branch
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={branchOrder}
                          onChange={(e) => setBranchOrder(e.target.value)}
                          className="mt-0.5 block w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-slate-950"
                        />
                      </label>
                      <label className="text-[10px] text-slate-500">
                        Gender
                        <select
                          value={gender}
                          onChange={(e) =>
                            setGender(
                              e.target.value as
                                | "MALE"
                                | "FEMALE"
                                | "OTHER"
                                | ""
                            )
                          }
                          className="mt-0.5 block rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-slate-950"
                        >
                          <option value="">—</option>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </label>
                    </div>
                  ) : (
                    <span>
                      Gen {m.generation} • Branch {m.branchOrder}
                    </span>
                  )}
                </td>

                {/* Parents / Spouse */}
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {m.parents.length > 0 && (
                    <span className="block">
                      Parents: {m.parents.join(" & ")}
                    </span>
                  )}
                  {m.spouses.length > 0 && (
                    <span className="block text-slate-500 dark:text-slate-400">
                      Spouse: {m.spouses.join(", ")}
                    </span>
                  )}
                  {m.parents.length === 0 && m.spouses.length === 0 && "—"}
                </td>

                {/* Living / Deceased Indicator + Verified */}
                <td className="px-4 py-3">
                  {isRowEditing ? (
                    <div className="space-y-1.5 text-[11px]">
                      <label className="flex items-center gap-1.5 font-medium">
                        <input
                          type="checkbox"
                          checked={isLiving}
                          onChange={(e) => setIsLiving(e.target.checked)}
                        />
                        <span>Living (unchecked = Deceased)</span>
                      </label>
                      <label className="flex items-center gap-1.5 font-medium">
                        <input
                          type="checkbox"
                          checked={verifiedByElder}
                          onChange={(e) => setVerifiedByElder(e.target.checked)}
                        />
                        <span>Elder Verified</span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.isLiving ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <HeartPulse className="h-3 w-3" />
                          Living
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Skull className="h-3 w-3" />
                          Deceased
                        </span>
                      )}

                      {m.verifiedByElder && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-mbiine-gold/20 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-mbiine-gold">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                    </div>
                  )}
                </td>

                {/* Portal Account */}
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                  {m.portalAccount ? (
                    <span className="rounded-md bg-mbiine-cyan/15 px-2 py-0.5 text-[10px] font-bold text-cyan-800 dark:text-mbiine-cyan">
                      {m.portalAccount.role}
                    </span>
                  ) : (
                    "Tree only"
                  )}
                </td>

                {/* Edit & Delete Controls */}
                {canManage && (
                  <td className="px-4 py-3 text-right">
                    {isRowEditing ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={(e) => handleSaveEdit(e, m.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-mbiine-cyan px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                        >
                          <Check className="h-3 w-3" />
                          Save
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={cancelEditing}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => startEditing(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-mbiine-cyan hover:text-cyan-800 disabled:opacity-50 dark:border-white/15 dark:text-slate-200 dark:hover:text-mbiine-cyan"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        {!m.isRootAncestor && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(m)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}