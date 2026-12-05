import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/sign-in",
  },
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "Email or WhatsApp", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawId =
          typeof credentials?.identifier === "string"
            ? credentials.identifier.trim()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!rawId || !password) return null;

        const normalizedEmail = rawId.toLowerCase();
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: normalizedEmail }, { phoneWhatsapp: rawId }],
          },
          include: { member: true },
        });

        if (!user || !user.passwordHash) return null;
        if (user.status !== "APPROVED") return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.member?.fullName ?? user.email ?? "Family Member",
          role: user.role,
          status: user.status,
          memberId: user.memberId,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.status = user.status;
        token.memberId = user.memberId ?? null;
        token.mustChangePassword = Boolean(user.mustChangePassword);
      }

      if (
        trigger === "update" &&
        typeof session?.mustChangePassword === "boolean"
      ) {
        token.mustChangePassword = session.mustChangePassword;
      }

      // Sync latest mustChangePassword state from DB when token has a user id
      if (token.id && (trigger === "update" || token.mustChangePassword === true)) {
        const fresh = await prisma.user.findUnique({
          where: { id: String(token.id) },
          select: { mustChangePassword: true, role: true, status: true },
        });
        if (fresh) {
          token.mustChangePassword = fresh.mustChangePassword;
          token.role = fresh.role;
          token.status = fresh.status;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = (token.role as "ADMIN" | "ELDER" | "MEMBER") ?? "MEMBER";
        session.user.status =
          (token.status as "PENDING" | "APPROVED" | "SUSPENDED") ?? "PENDING";
        session.user.memberId = (token.memberId as string | null) ?? null;
        session.user.mustChangePassword = Boolean(token.mustChangePassword);
      }
      return session;
    },
  },
});