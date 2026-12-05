"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { KeyRound, ShieldAlert } from "lucide-react";
import { completeFirstLoginPasswordChange } from "@/actions/password";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { update } = useSession();
  const [isPending, startTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await completeFirstLoginPasswordChange({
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

      toast.success(res.message);
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-mbiine-gold/40 bg-mbiine-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-mbiine-gold/20 p-2.5 text-amber-700 dark:text-mbiine-gold">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-mbiine-white">
              Set Your Personal Password
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Your account was approved with a temporary password. Replace it now to keep your family account secure.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Temporary Password (from Email or WhatsApp)
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter temporary password"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-mbiine-cyan focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-mbiine-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              New Password (at least 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create a strong new password"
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

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-mbiine-cyan px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {isPending ? "Saving Password..." : "Save New Password"}
          </button>
        </form>
      </section>
    </main>
  );
}