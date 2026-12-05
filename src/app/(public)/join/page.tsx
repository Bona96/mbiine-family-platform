"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ShieldCheck, UserPlus } from "lucide-react";
import { submitJoinRequest } from "@/actions/join";

export default function JoinPage() {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [preferredChannel, setPreferredChannel] = useState<"WHATSAPP" | "EMAIL">(
    "WHATSAPP"
  );
  const [relationshipNote, setRelationshipNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await submitJoinRequest({
        fullName,
        email,
        phoneWhatsapp,
        preferredChannel,
        relationshipNote,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message);
      setSubmitted(true);
    });
  };

  return (
    <main className="mx-auto flex min-h-[85vh] max-w-2xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Welcome Gate
        </Link>
      </div>

      <section className="rounded-2xl border border-cyan-500/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/90 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-400/15 p-2.5 text-amber-500 dark:text-amber-300">
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Request Family Access
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              New requests are reviewed by an Elder or Admin first. Once approved, your initial password is sent privately to your email or WhatsApp.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3.5 text-xs text-slate-700 dark:text-cyan-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500 dark:text-cyan-300" />
          <span>
            Privacy &amp; care first: family records are locked to verified relatives only—and by God&apos;s grace we shall be safe.
          </span>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
            <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
              Join Request Submitted
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              An Elder or Admin will review your request and send your private sign-in credentials via{" "}
              <strong className="text-slate-900 dark:text-white">
                {preferredChannel === "WHATSAPP" ? "WhatsApp" : "Email"}
              </strong>
              .
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/sign-in"
                className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Mukama Grace"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="e.g., +256700000000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Where Should Private Credentials Be Sent?
              </label>
              <select
                value={preferredChannel}
                onChange={(e) =>
                  setPreferredChannel(e.target.value as "WHATSAPP" | "EMAIL")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              >
                <option value="WHATSAPP">WhatsApp</option>
                <option value="EMAIL">Email</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                How Are You Connected to the Mbiine Family? *
              </label>
              <textarea
                rows={3}
                required
                value={relationshipNote}
                onChange={(e) => setRelationshipNote(e.target.value)}
                placeholder="e.g., Child of [Parent Name] in [Branch/House]..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-white/15 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {isPending ? "Submitting Request..." : "Request Approval to Join"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Already approved?{" "}
          <Link
            href="/sign-in"
            className="font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
          >
            Sign in here
          </Link>
        </p>
      </section>
    </main>
  );
}