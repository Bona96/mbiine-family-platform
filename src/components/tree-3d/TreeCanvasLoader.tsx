"use client";

import dynamic from "next/dynamic";
import { TreeMemberInput, TreeUnionInput } from "@/lib/tree-3d-layout";

export interface TreeCanvasLoaderProps {
  members: TreeMemberInput[];
  unions: TreeUnionInput[];
  newlyAddedIds?: string[];
  onSelectMember: (member: TreeMemberInput) => void;
  onQuickAddRelative: (member: TreeMemberInput) => void;
}

const DynamicMbiineTreeScene = dynamic(
  () =>
    import("@/components/tree-3d/MbiineTreeScene").then(
      (mod) => mod.MbiineTreeScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[72vh] min-h-130 w-full items-center justify-center rounded-2xl border border-cyan-500/25 bg-slate-950/80 text-sm text-cyan-200">
        Loading living 3D family tree...
      </div>
    ),
  }
);

export function TreeCanvasLoader(props: TreeCanvasLoaderProps) {
  return <DynamicMbiineTreeScene {...props} />;
}