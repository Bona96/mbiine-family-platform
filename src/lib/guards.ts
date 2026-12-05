// src/lib/guards.ts
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export async function requireApprovedMember() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  // Ensure the token's user ID still exists and is approved in the database
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true, mustChangePassword: true },
  });

  if (!dbUser) {
    redirect("/sign-in");
  }

  if (dbUser.status !== "APPROVED") {
    redirect("/pending-approval");
  }

  return {
    ...session.user,
    id: dbUser.id,
    role: dbUser.role,
    status: dbUser.status,
    mustChangePassword: dbUser.mustChangePassword,
  };
}