"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Box,
  GitBranch,
  List,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { TreeMemberInput, TreeUnionInput } from "@/lib/tree-3d-layout";
import { TreeCanvasLoader } from "@/components/tree-3d/TreeCanvasLoader";
import { AddRelativeDrawer } from "@/components/tree-3d/AddRelativeDrawer";
import { MoveBranchPanel } from "./MoveBranchPanel";

interface TreeWorkspaceClientProps {
  initialMembers: TreeMemberInput[];
  initialUnions: TreeUnionInput[];
}

export function TreeWorkspaceClient({
  initialMembers,
  initialUnions,
}: TreeWorkspaceClientProps) {
  const router = useRouter();
  const [members, setMembers] = useState<TreeMemberInput[]>(initialMembers);
  const [unions, setUnions] = useState<TreeUnionInput[]>(initialUnions);
  const [newlyAddedIds, setNewlyAddedIds] = useState<string[]>([]);
  const [selectedMember, setSelectedMember] = useState<TreeMemberInput | null>(
    initialMembers.find((m) => m.isRootAncestor) ?? initialMembers[0] ?? null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerAnchor, setDrawerAnchor] = useState<TreeMemberInput | null>(null);
  const [viewMode, setViewMode] = useState<"3d" | "list">("3d");
  const [branchTargetMember, setBranchTargetMember] =
    useState<TreeMemberInput | null>(null);

  // Sync client state when router.refresh() delivers fresh server props
  useEffect(() => {
    setMembers(initialMembers);
    setUnions(initialUnions);

    setSelectedMember((prev) => {
      if (!prev) {
        return (
          initialMembers.find((m) => m.isRootAncestor) ??
          initialMembers[0] ??
          null
        );
      }
      return initialMembers.find((m) => m.id === prev.id) ?? prev;
    });

    setBranchTargetMember((prev) =>
      prev ? initialMembers.find((m) => m.id === prev.id) ?? null : null
    );

    const serverMemberIds = new Set(initialMembers.map((m) => m.id));
    setNewlyAddedIds((prev) => prev.filter((id) => serverMemberIds.has(id)));
  }, [initialMembers, initialUnions]);

  const unionMap = useMemo(
    () => new Map(unions.map((u) => [u.id, u])),
    [unions]
  );

  const memberNameMap = useMemo(
    () => new Map(members.map((m) => [m.id, m.fullName])),
    [members]
  );

  const openAddForMember = (member: TreeMemberInput) => {
    setBranchTargetMember(null);
    setDrawerAnchor(member);
    setDrawerOpen(true);
  };

  const openMoveForMember = (member: TreeMemberInput) => {
    setDrawerOpen(false);
    setSelectedMember(member);
    setBranchTargetMember((prev) => (prev?.id === member.id ? null : member));
  };

  const handleMemberCreated = (created: {
    id: string;
    fullName: string;
    nickname?: string | null;
    gender?: string | null;
    birthYear?: number | null;
    isLiving: boolean;
    isRootAncestor: boolean;
    generation: number;
    verifiedByElder: boolean;
    parentUnionId?: string | null;
    createdUnionId?: string | null;
  }) => {
    const newMemberNode: TreeMemberInput = {
      id: created.id,
      fullName: created.fullName,
      nickname: created.nickname ?? null,
      gender: created.gender ?? null,
      birthYear: created.birthYear ?? null,
      isLiving: created.isLiving,
      isRootAncestor: created.isRootAncestor,
      generation: created.generation,
      verifiedByElder: created.verifiedByElder,
      parentUnionId: created.parentUnionId ?? null,
    };

    setMembers((prev) =>
      prev.some((m) => m.id === newMemberNode.id)
        ? prev.map((m) => (m.id === newMemberNode.id ? newMemberNode : m))
        : [...prev, newMemberNode]
    );

    if (created.createdUnionId && drawerAnchor) {
      setUnions((prev) => {
        const existingIndex = prev.findIndex(
          (u) => u.id === created.createdUnionId
        );

        if (existingIndex !== -1) {
          return prev.map((u, idx) =>
            idx === existingIndex
              ? {
                  ...u,
                  partnerBId:
                    u.partnerAId === drawerAnchor.id
                      ? created.id
                      : u.partnerBId,
                  partnerAId:
                    u.partnerAId === drawerAnchor.id
                      ? u.partnerAId
                      : created.id,
                }
              : u
          );
        }

        const anchorUnionCount = prev.filter(
          (u) =>
            u.partnerAId === drawerAnchor.id || u.partnerBId === drawerAnchor.id
        ).length;

        const isSpouse =
          !created.parentUnionId && drawerAnchor.generation === created.generation;

        const newUnion: TreeUnionInput = {
          id: created.createdUnionId!,
          unionOrder: anchorUnionCount + 1,
          label: null,
          partnerAId: isSpouse ? drawerAnchor.id : created.id,
          partnerBId: isSpouse ? created.id : null,
        };

        return [...prev, newUnion];
      });
    }

    setNewlyAddedIds((prev) => [...prev, created.id]);
    setSelectedMember(newMemberNode);
    router.refresh();
  };

  const handleMemberReassigned = (updated: {
    id: string;
    generation: number;
    parentUnionId?: string | null;
    verifiedByElder: boolean;
  }) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === updated.id
          ? {
              ...m,
              generation: updated.generation,
              parentUnionId: updated.parentUnionId ?? null,
              verifiedByElder: updated.verifiedByElder,
            }
          : m
      )
    );

    setSelectedMember((prev) =>
      prev && prev.id === updated.id
        ? {
            ...prev,
            generation: updated.generation,
            parentUnionId: updated.parentUnionId ?? null,
            verifiedByElder: updated.verifiedByElder,
          }
        : prev
    );

    setBranchTargetMember(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-cyan-500/25 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/90 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Dynamic Family Lineage
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Select any relative in the 3D tree to add a son, daughter, child, or spouse/partner—new branches grow automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "3d"
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D Tree
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" /> Branch List
            </button>
          </div>

          {selectedMember && (
            <>
              <button
                type="button"
                onClick={() => openAddForMember(selectedMember)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <UserPlus className="h-4 w-4" />
                Add Relative to {selectedMember.fullName.split(" ")[0]}
              </button>

              <button
                type="button"
                onClick={() => openMoveForMember(selectedMember)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-400/20 dark:text-amber-200"
              >
                <ArrowRightLeft className="h-4 w-4" />
                Move {selectedMember.fullName.split(" ")[0]}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Move Branch Panel for the exact tapped member */}
      {branchTargetMember && (
        <MoveBranchPanel
          member={branchTargetMember}
          allMembers={members}
          unions={unions}
          onCancel={() => setBranchTargetMember(null)}
          onMemberReassigned={handleMemberReassigned}
        />
      )}

      {/* Main View: 3D Scene or Lightweight Branch List */}
      {viewMode === "3d" ? (
        <TreeCanvasLoader
          members={members}
          unions={unions}
          newlyAddedIds={newlyAddedIds}
          onSelectMember={(m) => {
            setSelectedMember(m);
            if (branchTargetMember && branchTargetMember.id !== m.id) {
              setBranchTargetMember(null);
            }
          }}
          onQuickAddRelative={(m) => openAddForMember(m)}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => {
            const parentUnion = m.parentUnionId
              ? unionMap.get(m.parentUnionId)
              : undefined;
            const anchorName = parentUnion
              ? memberNameMap.get(parentUnion.partnerAId) ?? "Lineage"
              : null;
            const isTargetForMove = branchTargetMember?.id === m.id;

            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm dark:bg-slate-900/90 ${
                  isTargetForMove
                    ? "border-amber-400 ring-2 ring-amber-400/30 dark:border-amber-400"
                    : "border-slate-200 dark:border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {m.fullName}
                    </h3>
                    <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                      Gen {m.generation}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {m.isRootAncestor
                      ? "Root Patriarch"
                      : anchorName
                      ? `Branch under ${anchorName}`
                      : "Family Member"}
                    {m.birthYear ? ` • Born ${m.birthYear}` : ""}
                  </p>
                  {m.verifiedByElder && (
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" /> Elder Verified
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddForMember(m)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Add Relative
                  </button>

                  <button
                    type="button"
                    onClick={() => openMoveForMember(m)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-400/20 dark:text-amber-200"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    {isTargetForMove ? "Close Move" : "Move Branch"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddRelativeDrawer
        open={drawerOpen}
        anchorMember={drawerAnchor}
        allMembers={members}
        unions={unions}
        onClose={() => setDrawerOpen(false)}
        onMemberCreated={handleMemberCreated}
      />
    </div>
  );
}