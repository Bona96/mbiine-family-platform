import React from "react";
import { requireApprovedMember } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import {  MembersDirectoryClient } from "@/components/members/MembersDirectoryClient";
import { DirectoryMemberDto } from "@/types/family";

export default async function MembersPage() {
  const actor = await requireApprovedMember();
  const canManage = actor.role === "ADMIN" || actor.role === "ELDER";

  const members = await prisma.member.findMany({
    orderBy: [
      { isRootAncestor: "desc" },
      { generation: "asc" },
      { branchOrder: "asc" },
      { fullName: "asc" },
    ],
    include: {
      parentUnion: {
        include: {
          partnerA: { select: { fullName: true } },
          partnerB: { select: { fullName: true } },
        },
      },
      unionsAsFirst: {
        include: {
          partnerB: { select: { fullName: true } },
          _count: { select: { children: true } },
        },
      },
      unionsAsSecond: {
        include: {
          partnerA: { select: { fullName: true } },
          _count: { select: { children: true } },
        },
      },
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
        },
      },
      _count: {
        select: { stories: true },
      },
    },
  });

  const serializedMembers: DirectoryMemberDto[] = members.map((m) => {
    const parents = [
      m.parentUnion?.partnerA?.fullName,
      m.parentUnion?.partnerB?.fullName,
    ].filter((name): name is string => Boolean(name));

    const spouses = [
      ...m.unionsAsFirst.map((u) => u.partnerB?.fullName),
      ...m.unionsAsSecond.map((u) => u.partnerA?.fullName),
    ].filter((name): name is string => Boolean(name));

    const childrenCount =
      m.unionsAsFirst.reduce((sum, u) => sum + u._count.children, 0) +
      m.unionsAsSecond.reduce((sum, u) => sum + u._count.children, 0);

    return {
      id: m.id,
      fullName: m.fullName,
      nickname: m.nickname,
      gender:
        m.gender === "MALE" || m.gender === "FEMALE" || m.gender === "OTHER"
          ? m.gender
          : null,
      birthYear: m.birthYear,
      isLiving: m.isLiving,
      isRootAncestor: m.isRootAncestor,
      generation: m.generation,
      branchOrder: m.branchOrder,
      bio: m.bio,
      verifiedByElder: m.verifiedByElder,
      parents,
      spouses,
      childrenCount,
      storiesCount: m._count.stories,
      portalAccount: m.user
        ? {
            email: m.user.email,
            role: m.user.role,
            status: m.user.status,
          }
        : null,
    };
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <MembersDirectoryClient
        members={serializedMembers}
        canManage={canManage}
      />
    </main>
  );
}