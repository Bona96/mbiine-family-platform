"use client";

import React from "react";
import {
  Filter,
  LayoutGrid,
  Layers,
  List,
  Search,
  Sparkles,
  X,
} from "lucide-react";

export type DirectoryViewMode = "CARDS" | "TABLE" | "GENERATIONS";
export type MemberSortOption =
  | "LINEAGE"
  | "NAME_ASC"
  | "BIRTH_ASC"
  | "BIRTH_DESC";

export interface MemberFilterState {
  query: string;
  generation: string; // "ALL" or numeric string
  living: "ALL" | "LIVING" | "PASSED";
  verification: "ALL" | "VERIFIED" | "UNVERIFIED";
  accountLink: "ALL" | "LINKED" | "UNLINKED";
  sortBy: MemberSortOption;
}

const SMART_TOKEN_HINTS = [
  { label: "Gen 1", token: "gen:1" },
  { label: "Living", token: "living:yes" },
  { label: "Elder Verified", token: "verified:yes" },
  { label: "Portal Linked", token: "account:linked" },
];

export function MemberSearchFilterBar({
  filters,
  onChange,
  viewMode,
  onViewModeChange,
  generations,
  totalCount,
  filteredCount,
}: {
  filters: MemberFilterState;
  onChange: (next: MemberFilterState) => void;
  viewMode: DirectoryViewMode;
  onViewModeChange: (mode: DirectoryViewMode) => void;
  generations: number[];
  totalCount: number;
  filteredCount: number;
}) {
  const hasActiveFilters =
    filters.query.trim() !== "" ||
    filters.generation !== "ALL" ||
    filters.living !== "ALL" ||
    filters.verification !== "ALL" ||
    filters.accountLink !== "ALL";

  const resetAll = () => {
    onChange({
      query: "",
      generation: "ALL",
      living: "ALL",
      verification: "ALL",
      accountLink: "ALL",
      sortBy: "LINEAGE",
    });
  };

  const appendSearchToken = (token: string) => {
    const existing = filters.query.trim();
    if (existing.toLowerCase().includes(token.toLowerCase())) return;
    onChange({
      ...filters,
      query: existing ? `${existing} ${token}` : token,
    });
  };

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-mbiine-white p-4 shadow-xs dark:border-white/10 dark:bg-slate-900">
      {/* Row 1: Rich Search Input + View Mode Switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mbiine-cyan" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder='Search name, nickname, parent, spouse, bio, or try "gen:1", "verified:yes", "born:>1980"...'
            aria-label="Search family members"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, query: "" })}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* View Switcher */}
        <div
          role="group"
          aria-label="Directory view mode"
          className="inline-flex shrink-0 self-start rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-slate-950 lg:self-auto"
        >
          <button
            type="button"
            onClick={() => onViewModeChange("CARDS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "CARDS"
                ? "bg-mbiine-cyan text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("TABLE")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "TABLE"
                ? "bg-mbiine-cyan text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("GENERATIONS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "GENERATIONS"
                ? "bg-mbiine-gold text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            By Generation
          </button>
        </div>
      </div>

      {/* Row 2: Faceted Filter Controls */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Filter by generation"
          value={filters.generation}
          onChange={(e) => onChange({ ...filters, generation: e.target.value })}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="ALL">All Generations</option>
          {generations.map((g) => (
            <option key={g} value={String(g)}>
              {g === 0 ? "Gen 0 (Root Ancestor)" : `Generation ${g}`}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by living status"
          value={filters.living}
          onChange={(e) =>
            onChange({
              ...filters,
              living: e.target.value as MemberFilterState["living"],
            })
          }
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="ALL">Living & Passed</option>
          <option value="LIVING">Living Members</option>
          <option value="PASSED">Passed / Ancestors</option>
        </select>

        <select
          aria-label="Filter by elder verification"
          value={filters.verification}
          onChange={(e) =>
            onChange({
              ...filters,
              verification: e.target.value as MemberFilterState["verification"],
            })
          }
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="ALL">All Verification States</option>
          <option value="VERIFIED">Elder Verified</option>
          <option value="UNVERIFIED">Needs Verification</option>
        </select>

        <select
          aria-label="Filter by portal account"
          value={filters.accountLink}
          onChange={(e) =>
            onChange({
              ...filters,
              accountLink: e.target.value as MemberFilterState["accountLink"],
            })
          }
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="ALL">All Portal Statuses</option>
          <option value="LINKED">Linked Portal User</option>
          <option value="UNLINKED">Tree Record Only</option>
        </select>

        <select
          aria-label="Sort members"
          value={filters.sortBy}
          onChange={(e) =>
            onChange({
              ...filters,
              sortBy: e.target.value as MemberSortOption,
            })
          }
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="LINEAGE">Sort: Lineage & Branch</option>
          <option value="NAME_ASC">Sort: Name (A–Z)</option>
          <option value="BIRTH_ASC">Sort: Birth Year (Oldest)</option>
          <option value="BIRTH_DESC">Sort: Birth Year (Youngest)</option>
        </select>
      </div>

      {/* Row 3: Quick Smart-Token Chips + Match Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3 w-3 text-mbiine-gold" />
            Quick filters:
          </span>
          {SMART_TOKEN_HINTS.map((hint) => (
            <button
              key={hint.token}
              type="button"
              onClick={() => appendSearchToken(hint.token)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700 transition hover:border-mbiine-cyan hover:text-cyan-800 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300 dark:hover:text-mbiine-cyan"
            >
              + {hint.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
            <Filter className="h-3 w-3 text-mbiine-cyan" />
            Showing {filteredCount} of {totalCount}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="font-semibold text-rose-600 hover:underline dark:text-rose-400"
            >
              Reset all
            </button>
          )}
        </div>
      </div>
    </section>
  );
}