import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";
import { TreeWorkspaceClient } from "@/components/tree-3d/TreeWorkspaceClient";

export default async function FamilyTreePage() {
  await requireApprovedMember();

  const [members, unions] = await Promise.all([
    prisma.member.findMany({
      orderBy: [{ generation: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        fullName: true,
        nickname: true,
        gender: true,
        birthYear: true,
        isLiving: true,
        isRootAncestor: true,
        generation: true,
        verifiedByElder: true,
        parentUnionId: true,
      },
    }),
    prisma.familyUnion.findMany({
      orderBy: [{ unionOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        unionOrder: true,
        label: true,
        partnerAId: true,
        partnerBId: true,
      },
    }),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Mbiine Family Tree
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Interactive tree starting from Grandfather Mbiine, supporting multiple unions and growing branches as new relatives join.
        </p>
      </div>

      <TreeWorkspaceClient
        initialMembers={members}
        initialUnions={unions}
      />
    </main>
  );
}