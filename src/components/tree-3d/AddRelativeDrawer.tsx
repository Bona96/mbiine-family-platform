"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import { X, UserPlus, HeartHandshake, GitBranch } from "lucide-react";
import { addRelativeToTree } from "@/actions/family-tree";
import { TreeMemberInput, TreeUnionInput } from "@/lib/tree-3d-layout";
import { AddRelativeDrawerProps, RelationChoice } from "@/types/family";

export function AddRelativeDrawer({
  open,
  anchorMember,
  allMembers,
  unions,
  onClose,
  onMemberCreated,
}: AddRelativeDrawerProps) {
  const [isPending, startTransition] = useTransition();
  const [relationType, setRelationType] = useState<RelationChoice>("SON_OF");
  const [unionId, setUnionId] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [birthYear, setBirthYear] = useState("");
  const [isLiving, setIsLiving] = useState(true);
  const [bio, setBio] = useState("");

  if (!open || !anchorMember) return null;

  const anchorUnions = unions.filter(
    (u) => u.partnerAId === anchorMember.id || u.partnerBId === anchorMember.id
  );

  const getPartnerName = (u: TreeUnionInput) => {
    const partnerId = u.partnerAId === anchorMember.id ? u.partnerBId : u.partnerAId;
    if (!partnerId) return "Single-line branch";
    return allMembers.find((m) => m.id === partnerId)?.fullName ?? "Partner";
  };

  const isChildRelation =
    relationType === "SON_OF" ||
    relationType === "DAUGHTER_OF" ||
    relationType === "CHILD_OF";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await addRelativeToTree({
        anchorMemberId: anchorMember.id,
        relationType,
        unionId: isChildRelation && unionId ? unionId : null,
        fullName,
        nickname: nickname || undefined,
        gender: relationType === "CHILD_OF" ? gender : undefined,
        birthYear: birthYear ? Number(birthYear) : null,
        isLiving,
        bio: bio || undefined,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(`${res.member.fullName} added to the Mbiine family tree`);
      onMemberCreated({
        ...res.member,
        createdUnionId: res.createdUnionId,
      });

      setFullName("");
      setNickname("");
      setBirthYear("");
      setBio("");
      setUnionId("");
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-999 flex justify-center bg-slate-950/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-cyan-500/30 bg-slate-900 p-6 text-white shadow-2xl">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-400">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Register Family Member</h2>
                <p className="text-xs text-slate-400">
                  Connected to{" "}
                  <span className="font-semibold text-amber-300">
                    {anchorMember.fullName}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form id="add-relative-form" onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Relationship Selector */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Relationship to {anchorMember.fullName.split(" ")[0]}
              </label>
              <select
                value={relationType}
                onChange={(e) => setRelationType(e.target.value as RelationChoice)}
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="SON_OF">Son of {anchorMember.fullName}</option>
                <option value="DAUGHTER_OF">Daughter of {anchorMember.fullName}</option>
                <option value="CHILD_OF">Child of {anchorMember.fullName}</option>
                <option value="SPOUSE_OF">Spouse / Partner of {anchorMember.fullName}</option>
                <option value="PARENT_OF">Parent of {anchorMember.fullName}</option>
              </select>
            </div>

            {/* Union / Spouse Branch Selector when adding a child */}
            {isChildRelation && anchorUnions.length > 0 && (
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <GitBranch className="h-3.5 w-3.5" />
                  Which Union / Branch?
                </label>
                <select
                  value={unionId}
                  onChange={(e) => setUnionId(e.target.value)}
                  className="w-full rounded-lg border border-amber-400/30 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">
                    Auto-select ({getPartnerName(anchorUnions[0])})
                  </option>
                  {anchorUnions.map((u) => (
                    <option key={u.id} value={u.id}>
                      Union #{u.unionOrder}: {anchorMember.fullName} &amp; {getPartnerName(u)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Tumusiime Ivan"
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nickname
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Birth Year
                </label>
                <input
                  type="number"
                  min={1800}
                  max={2026}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  placeholder="e.g., 1996"
                  className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {relationType === "CHILD_OF" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")
                  }
                  className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            )}

            <label className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-slate-950/60 p-3 text-sm">
              <input
                type="checkbox"
                checked={isLiving}
                onChange={(e) => setIsLiving(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400"
              />
              <HeartHandshake className="h-4 w-4 text-amber-400" />
              <span>Currently living family member</span>
            </label>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Notes / Branch Story
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Optional family notes, home area, or milestone..."
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </form>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-relative-form"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {isPending ? "Growing Branch..." : "Add to Tree"}
          </button>
        </div>
      </div>
    </div>
  );
}