"use server";

import { signOut } from "@/lib/auth";

export async function signOutFamilyMember() {
  await signOut({ redirectTo: "/sign-in" });
}