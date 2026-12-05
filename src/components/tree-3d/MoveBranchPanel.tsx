"use client";

import React, { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRightLeft, Check, X } from "lucide-react";
import { reassignFamilyMemberBranch } from "@/actions/family-tree";
import { TreeMemberInput, TreeUnionInput } from "@/lib/tree-3d-layout";

interface MoveBranchPanelProps {
  member: TreeMemberInput;
  allMembers: TreeMemberInput[];
  unions: TreeUnionInput[];
  onCancel: () => void;
  onMemberReassigned: (updatedMember: {
    id: string;
    generation: number;
    parentUnionId?: string | null;
    verifiedByElder: boolean;
  }) => void;
}

export function MoveBranchPanel({
  member,
  allMembers,
  unions,
  onCancel,
  onMemberReassigned,
}: MoveBranchPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [linkType, setLinkType] = useState<"CHILD_OF_UNION" | "SPOUSE_OF_UNION">(
    "CHILD_OF_UNION"
  );
  const [targetUnionId, setTargetUnionId] = useState<string>(
    member.parentUnionId ?? unions[0]?.id ?? ""
  );

  const memberNameMap = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m.fullName])),
    [allMembers]
  );

  const formatUnionLabel = (union: TreeUnionInput) => {
    const pA = memberNameMap.get(union.partnerAId) ?? "Partner A";
    const pB = union.partnerBId
      ? memberNameMap.get(union.partnerBId) ?? "Partner B"
      : null;
    const partnersText = pB ? `${pA} & ${pB}` : `${pA} (Single-line)`;
    return union.label?.trim()
      ? `${union.label.trim()} — ${partnersText}`
      : `Union #${union.unionOrder}: ${partnersText}`;
  };

  const handleMove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUnionId) {
      toast.error("Please select a target union or branch.");
      return;
    }

    startTransition(async () => {
      const res = await reassignFamilyMemberBranch({
        memberId: member.id,
        targetUnionId,
        linkType,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(`Moved ${res.member.fullName} to the selected branch`);
      onMemberReassigned({
        id: res.member.id,
        generation: res.member.generation,
        parentUnionId: res.member.parentUnionId,
        verifiedByElder: res.member.verifiedByElder,
      });
      onCancel();
    });
  };

  return (
    <form
      onSubmit={handleMove}
      className="mt-3 space-y-3 rounded-xl border border-amber-400/30 bg-slate-900/95 p-3.5 text-white"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
          <ArrowRightLeft className="h-3.5 w-3.5" />
          Reassign {member.fullName}
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Cancel branch move"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div>
        <label className="mb-1 block text-xs text-slate-300">
          Placement Type
        </label>
        <select
          value={linkType}
          onChange={(e) =>
            setLinkType(e.target.value as "CHILD_OF_UNION" | "SPOUSE_OF_UNION")
          }
          className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="CHILD_OF_UNION">Child of Selected Union</option>
          <option value="SPOUSE_OF_UNION">Spouse / Partner of Selected Union</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs text-slate-300">
          Target Family Union / Branch
        </label>
        <select
          value={targetUnionId}
          onChange={(e) => setTargetUnionId(e.target.value)}
          className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="" disabled>
            Select a branch...
          </option>
          {unions.map((u) => (
            <option key={u.id} value={u.id}>
              {formatUnionLabel(u)}
              {u.id === member.parentUnionId ? " (Current)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending || !targetUnionId}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
        >
          <Check className="h-3.5 w-3.5" />
          {isPending ? "Moving..." : "Save Branch Move"}
        </button>
      </div>
    </form>
  );
}