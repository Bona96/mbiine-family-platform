import React from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireApprovedMember } from "@/lib/guards";
import { signOut } from "@/lib/auth";
import { PortalShell } from "@/components/layout/PortalShell";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireApprovedMember();

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { mustChangePassword: true },
  });

  const headerStore = await headers();
  const currentPath =
    headerStore.get("x-pathname") ??
    headerStore.get("next-url") ??
    "";

  const isOnChangePasswordRoute = currentPath.includes("/change-password");

  if (dbUser?.mustChangePassword && !isOnChangePasswordRoute) {
    redirect("/change-password");
  }

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <PortalShell
      userRole={user.role}
      userLabel={user.email ?? user.id}
      onSignOut={handleSignOut}
    >
      {children}
    </PortalShell>
  );
}