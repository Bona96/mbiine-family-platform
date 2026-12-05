import { redirect } from "next/navigation";
import { requireApprovedMember } from "@/lib/guards";
import { getElderDeskData } from "@/actions/elder-desk";
import { ElderDeskClient } from "@/components/elder-desk/ElderDeskClient";

export default async function ElderDeskPage() {
  const user = await requireApprovedMember();

  if (user.role !== "ADMIN" && user.role !== "ELDER") {
    redirect("/dashboard");
  }

  const data = await getElderDeskData();

  if (!data.ok) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Elder &amp; Admin Desk
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Confirm family ties for new join requests, assign roles, and dispatch private sign-in credentials.
        </p>
      </div>

      <ElderDeskClient
        actorRole={data.actorRole}
        initialRequests={data.pendingRequests}
        approvedCount={data.approvedCount}
      />
    </main>
  );
}