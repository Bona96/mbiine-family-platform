"use client";

import React, { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { KeyRound, ShieldCheck, UserCog } from "lucide-react";
import { changeMemberPassword } from "@/actions/password";

export default function MemberSettingsPage() {
  const { data: session, update } = useSession();
  const [isPending, startTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await changeMemberPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      if (typeof update === "function") {
        await update({ mustChangePassword: false });
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res.message);
    });
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-mbiine-cyan/35 bg-mbiine-cyan/10 px-3 py-1 text-xs font-semibold text-cyan-800 dark:text-mbiine-cyan">
          <UserCog className="h-3.5 w-3.5" /> Account Settings
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-mbiine-white">
          Security &amp; Password
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Update your password anytime to keep your family account protected.
        </p>
      </div>

      {/* Account Summary Card */}
      <section className="rounded-2xl border border-slate-200 bg-mbiine-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Signed-In Account
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-mbiine-white">
              {session?.user?.name ?? session?.user?.email ?? "Family Member"}
            </p>
            {session?.user?.email && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {session.user.email}
              </p>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-mbiine-gold/45 bg-mbiine-gold/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-mbiine-gold">
            <ShieldCheck className="h-3.5 w-3.5" />
            {session?.user?.role ?? "MEMBER"}
          </span>
        </div>
      </section>

      {/* Change Password Anytime Form */}
      <section className="rounded-2xl border border-mbiine-cyan/30 bg-mbiine-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
        <h2 className="text-base font-bold text-slate-900 dark:text-mbiine-white">
          Change Password
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Enter your current password, then choose a new password of at least 8 characters.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-mbiine-cyan px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {isPending ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </section>
    </main>
  );
}