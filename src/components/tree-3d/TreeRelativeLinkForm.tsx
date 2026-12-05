"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { GitBranch } from "lucide-react";

export interface RegisteredMemberOption {
  id: string;
  fullName: string;
  nickname?: string | null;
  generation: number;
  isLiving: boolean;
  verifiedByElder: boolean;
  isAlreadyPlacedInTree: boolean;
  accountStatus?: string | null;
  accountRole?: string | null;
}

export interface FamilyUnionOption {
  id: string;
  label: string;
  generation: number;
}

export interface LinkRelativePayload {
  mode: "existing" | "new";
  existingMemberId?: string;
  newMember?: {
    fullName: string;
    nickname?: string;
    gender?: "MALE" | "FEMALE" | "OTHER";
    birthYear?: number;
    isLiving: boolean;
  };
  linkType: "CHILD_OF_UNION" | "SPOUSE_OF_UNION";
  unionId: string;
}

interface TreeRelativeLinkFormProps {
  registeredMembers: RegisteredMemberOption[];
  unions: FamilyUnionOption[];
  onSubmitLink: (
    payload: LinkRelativePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onSuccess?: () => void;
}

export function TreeRelativeLinkForm({
  registeredMembers,
  unions,
  onSubmitLink,
  onSuccess,
}: TreeRelativeLinkFormProps) {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [search, setSearch] = useState("");
  const [onlyUnplaced, setOnlyUnplaced] = useState(true);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    registeredMembers.find((m) => !m.isAlreadyPlacedInTree)?.id ??
      registeredMembers[0]?.id ??
      ""
  );
  const [linkType, setLinkType] = useState<"CHILD_OF_UNION" | "SPOUSE_OF_UNION">(
    "CHILD_OF_UNION"
  );
  const [unionId, setUnionId] = useState<string>(unions[0]?.id ?? "");

  // New member fields
  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [birthYear, setBirthYear] = useState("");
  const [isLiving, setIsLiving] = useState(true);
  const [saving, setSaving] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registeredMembers.filter((m) => {
      if (onlyUnplaced && m.isAlreadyPlacedInTree) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        (m.nickname && m.nickname.toLowerCase().includes(q))
      );
    });
  }, [registeredMembers, search, onlyUnplaced]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unionId) {
      toast.error("Please select a family union to link to.");
      return;
    }

    if (mode === "existing" && !selectedMemberId) {
      toast.error("Please choose a registered member from the list.");
      return;
    }

    if (mode === "new" && !fullName.trim()) {
      toast.error("Please enter the new relative's full name.");
      return;
    }

    setSaving(true);
    try {
      const payload: LinkRelativePayload =
        mode === "existing"
          ? {
              mode: "existing",
              existingMemberId: selectedMemberId,
              linkType,
              unionId,
            }
          : {
              mode: "new",
              newMember: {
                fullName: fullName.trim(),
                nickname: nickname.trim() || undefined,
                gender,
                birthYear: birthYear ? Number(birthYear) : undefined,
                isLiving,
              },
              linkType,
              unionId,
            };

      const res = await onSubmitLink(payload);
      if (!res.ok) {
        toast.error(res.error || "Could not link member to family tree.");
        return;
      }

      toast.success("Family tree updated!");
      setFullName("");
      setNickname("");
      setBirthYear("");
      onSuccess?.();
    } catch {
      toast.error("Unexpected error while updating family tree.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-cyan-500/30 bg-white p-5 shadow-sm dark:bg-slate-900/90"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-cyan-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Add or Link Member to Family Tree
          </h3>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 p-0.5 text-xs dark:border-white/10">
          <button
            type="button"
            onClick={() => setMode("existing")}
            className={`rounded-lg px-3 py-1 font-semibold transition ${
              mode === "existing"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Registered Member
          </button>
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`rounded-lg px-3 py-1 font-semibold transition ${
              mode === "new"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            New Relative
          </button>
        </div>
      </div>

      {mode === "existing" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter registered members by name or nickname..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyUnplaced}
                onChange={(e) => setOnlyUnplaced(e.target.checked)}
                className="rounded border-slate-300"
              />
              Unplaced only
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Select Registered Member ({filteredMembers.length} shown)
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
            >
              {filteredMembers.length === 0 ? (
                <option value="">No matching registered members</option>
              ) : (
                filteredMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                    {m.nickname ? ` (${m.nickname})` : ""} — Gen {m.generation}
                    {m.isAlreadyPlacedInTree ? " [On Tree]" : " [Needs Placement]"}
                    {m.accountStatus ? ` • ${m.accountStatus}` : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nickname
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) =>
                setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Birth Year & Living Status
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="Year"
                className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={isLiving}
                  onChange={(e) => setIsLiving(e.target.checked)}
                />
                Living
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Relationship Role
          </label>
          <select
            value={linkType}
            onChange={(e) =>
              setLinkType(
                e.target.value as "CHILD_OF_UNION" | "SPOUSE_OF_UNION"
              )
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          >
            <option value="CHILD_OF_UNION">Child of Family Union</option>
            <option value="SPOUSE_OF_UNION">Spouse in Family Union</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Target Family Union
          </label>
          <select
            value={unionId}
            onChange={(e) => setUnionId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-white/15 dark:bg-slate-950 dark:text-white"
          >
            {unions.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} (Gen {u.generation})
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
      >
        {saving ? "Linking..." : "Save to Family Tree"}
      </button>
    </form>
  );
}