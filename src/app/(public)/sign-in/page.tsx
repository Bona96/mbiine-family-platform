"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error("Invalid credentials or account is still awaiting approval.");
        return;
      }

      toast.success("Welcome back to the Mbiine Family space.");
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <main className="mx-auto flex min-h-[85vh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Welcome Gate
        </Link>
      </div>

      <section className="rounded-2xl border border-cyan-500/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-cyan-500/15 p-2.5 text-cyan-500 dark:text-cyan-300">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Member Sign In
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use the email or WhatsApp number and private password sent after approval.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email or WhatsApp Number
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or +256700000000"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {isPending ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Need access first?{" "}
          <Link
            href="/join"
            className="font-semibold text-amber-600 hover:underline dark:text-amber-300"
          >
            Request to Join
          </Link>
        </p>
      </section>
    </main>
  );
}