"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  GitBranch,
  HeartHandshake,
  UserCheck,
  Users,
} from "lucide-react";
import {
  MemberSearchFilterBar,
  type DirectoryViewMode,
  type MemberFilterState,
} from "@/components/members/MemberSearchFilterBar";
import { MemberManagerCard } from "@/components/members/MemberManagerCard";
import { MemberDirectoryTable } from "@/components/members/MemberDirectoryTable";
import { DirectoryMemberDto } from "@/types/family";

function matchesRichQuery(member: DirectoryMemberDto, rawQuery: string): boolean {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed.split(/\s+/);
  const freeTerms: string[] = [];

  for (const token of tokens) {
    if (token.startsWith("gen:")) {
      const target = Number(token.slice(4));
      if (!Number.isNaN(target) && member.generation !== target) return false;
      continue;
    }
    if (token.startsWith("branch:")) {
      const target = Number(token.slice(7));
      if (!Number.isNaN(target) && member.branchOrder !== target) return false;
      continue;
    }
    if (token.startsWith("living:")) {
      const val = token.slice(7);
      if ((val === "yes" || val === "true") && !member.isLiving) return false;
      if ((val === "no" || val === "false") && member.isLiving) return false;
      continue;
    }
    if (token.startsWith("verified:")) {
      const val = token.slice(9);
      if ((val === "yes" || val === "true") && !member.verifiedByElder)
        return false;
      if ((val === "no" || val === "false") && member.verifiedByElder)
        return false;
      continue;
    }
    if (token.startsWith("account:")) {
      const val = token.slice(8);
      if (val === "linked" && !member.portalAccount) return false;
      if (val === "unlinked" && member.portalAccount) return false;
      continue;
    }
    if (token.startsWith("born:>")) {
      const year = Number(token.slice(6));
      if (!Number.isNaN(year) && (!member.birthYear || member.birthYear <= year))
        return false;
      continue;
    }
    if (token.startsWith("born:<")) {
      const year = Number(token.slice(6));
      if (!Number.isNaN(year) && (!member.birthYear || member.birthYear >= year))
        return false;
      continue;
    }

    freeTerms.push(token);
  }

  if (freeTerms.length === 0) return true;

  const haystack = [
    member.fullName,
    member.nickname,
    member.bio,
    member.birthYear ? String(member.birthYear) : "",
    member.portalAccount?.email,
    member.portalAccount?.role,
    ...member.parents,
    ...member.spouses,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return freeTerms.every((term) => haystack.includes(term));
}

export function MembersDirectoryClient({
  members,
  canManage,
}: {
  members: DirectoryMemberDto[];
  canManage: boolean;
}) {
  const [viewMode, setViewMode] = useState<DirectoryViewMode>("CARDS");
  const [filters, setFilters] = useState<MemberFilterState>({
    query: "",
    generation: "ALL",
    living: "ALL",
    verification: "ALL",
    accountLink: "ALL",
    sortBy: "LINEAGE",
  });

  const generations = useMemo(() => {
    const unique = new Set<number>(members.map((m) => m.generation));
    return Array.from(unique).sort((a, b) => a - b);
  }, [members]);

  const stats = useMemo(() => {
    const living = members.filter((m) => m.isLiving).length;
    const verified = members.filter((m) => m.verifiedByElder).length;
    const linked = members.filter((m) => Boolean(m.portalAccount)).length;
    return { total: members.length, living, verified, linked };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const list = members.filter((m) => {
      if (
        filters.generation !== "ALL" &&
        m.generation !== Number(filters.generation)
      ) {
        return false;
      }
      if (filters.living === "LIVING" && !m.isLiving) return false;
      if (filters.living === "PASSED" && m.isLiving) return false;
      if (filters.verification === "VERIFIED" && !m.verifiedByElder)
        return false;
      if (filters.verification === "UNVERIFIED" && m.verifiedByElder)
        return false;
      if (filters.accountLink === "LINKED" && !m.portalAccount) return false;
      if (filters.accountLink === "UNLINKED" && m.portalAccount) return false;

      return matchesRichQuery(m, filters.query);
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === "NAME_ASC") {
        return a.fullName.localeCompare(b.fullName);
      }
      if (filters.sortBy === "BIRTH_ASC") {
        return (a.birthYear ?? 9999) - (b.birthYear ?? 9999);
      }
      if (filters.sortBy === "BIRTH_DESC") {
        return (b.birthYear ?? -1) - (a.birthYear ?? -1);
      }
      if (a.isRootAncestor !== b.isRootAncestor) {
        return a.isRootAncestor ? -1 : 1;
      }
      if (a.generation !== b.generation) return a.generation - b.generation;
      if (a.branchOrder !== b.branchOrder) return a.branchOrder - b.branchOrder;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [members, filters]);

  const groupedByGeneration = useMemo(() => {
    const map = new Map<number, DirectoryMemberDto[]>();
    for (const member of filteredMembers) {
      const bucket = map.get(member.generation) ?? [];
      bucket.push(member);
      map.set(member.generation, bucket);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredMembers]);

  const renderMemberCardWithContext = (member: DirectoryMemberDto) => (
    <div key={member.id} className="space-y-2">
      <MemberManagerCard member={member} canManage={canManage} />
      {(member.parents.length > 0 ||
        member.spouses.length > 0 ||
        member.childrenCount > 0 ||
        member.portalAccount) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 text-[11px] text-slate-500 dark:text-slate-400">
          {member.nickname && (
            <span className="font-medium text-mbiine-cyan">
              “{member.nickname}”
            </span>
          )}
          {member.birthYear && <span>Born {member.birthYear}</span>}
          {member.parents.length > 0 && (
            <span>Parents: {member.parents.join(" & ")}</span>
          )}
          {member.spouses.length > 0 && (
            <span>Spouse: {member.spouses.join(", ")}</span>
          )}
          {member.childrenCount > 0 && (
            <span>
              {member.childrenCount}{" "}
              {member.childrenCount === 1 ? "child" : "children"}
            </span>
          )}
          {member.portalAccount && (
            <span className="rounded-full bg-mbiine-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-800 dark:text-mbiine-cyan">
              Portal {member.portalAccount.role}
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header + Summary Metrics */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-mbiine-white">
            Mbiine Family Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Browse lineage records across generations, filter by branch or status, and update member details.
          </p>
        </div>

        <Link
          href="/tree"
          className="inline-flex items-center gap-1.5 rounded-xl bg-mbiine-cyan px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90"
        >
          <GitBranch className="h-4 w-4" />
          Open 3D Family Tree
        </Link>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-3.5 dark:border-white/10 dark:bg-slate-900">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Users className="h-3.5 w-3.5 text-mbiine-cyan" />
            Total Recorded
          </span>
          <span className="mt-1 block text-xl font-extrabold text-slate-900 dark:text-mbiine-white">
            {stats.total}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-3.5 dark:border-white/10 dark:bg-slate-900">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <HeartHandshake className="h-3.5 w-3.5 text-emerald-500" />
            Living Relatives
          </span>
          <span className="mt-1 block text-xl font-extrabold text-slate-900 dark:text-mbiine-white">
            {stats.living}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-3.5 dark:border-white/10 dark:bg-slate-900">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <BadgeCheck className="h-3.5 w-3.5 text-mbiine-gold" />
            Elder Verified
          </span>
          <span className="mt-1 block text-xl font-extrabold text-slate-900 dark:text-mbiine-white">
            {stats.verified}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-3.5 dark:border-white/10 dark:bg-slate-900">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <UserCheck className="h-3.5 w-3.5 text-mbiine-cyan" />
            Portal Accounts
          </span>
          <span className="mt-1 block text-xl font-extrabold text-slate-900 dark:text-mbiine-white">
            {stats.linked}
          </span>
        </div>
      </div>

      {/* Rich Search & Filter Bar */}
      <MemberSearchFilterBar
        filters={filters}
        onChange={setFilters}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        generations={generations}
        totalCount={members.length}
        filteredCount={filteredMembers.length}
      />

      {/* Active View Output */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-mbiine-white p-8 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
          No family members match the current search and filter criteria.
        </div>
      ) : viewMode === "CARDS" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMembers.map(renderMemberCardWithContext)}
        </div>
      ) : viewMode === "TABLE" ? (
        <MemberDirectoryTable members={filteredMembers} canManage={canManage} />
      ) : (
        <div className="space-y-6">
          {groupedByGeneration.map(([gen, group]) => (
            <section key={gen} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-white/10">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-mbiine-gold">
                  {gen === 0
                    ? "Generation 0 — Root Ancestor"
                    : `Generation ${gen}`}
                </h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {group.length} {group.length === 1 ? "member" : "members"}
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {group.map(renderMemberCardWithContext)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}