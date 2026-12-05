import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_PATHS = new Set([
  "/",
  "/sign-in",
  "/join",
]);

const AUTH_EXEMPT_PREFIXES = [
  "/api/auth",
  "/_next",
  "/favicon.ico",
];

function isSafeRelativePath(target: string | null): target is string {
  if (!target) return false;
  // Reject protocol-relative ("//evil.com"), backslash ("/\\evil.com"), or scheme tricks
  if (!target.startsWith("/") || target.startsWith("//") || target.includes("\\")) {
    return false;
  }
  return true;
}

function buildHardenedRedirect(req: NextRequest, pathname: string, query?: Record<string, string>) {
  const url = new URL(pathname, req.url);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
  }
  const res = NextResponse.redirect(url, { status: 307 });
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

function applySecurityHeaders(res: NextResponse) {
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("X-Content-Type-Options", "nosniff");
    res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    return res;
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (AUTH_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return applySecurityHeaders(NextResponse.next());
  }

  // Block direct access to internal/dot paths
  if (pathname.split("/").some((segment) => segment.startsWith("."))) {
    return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }));
  }

  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  const secureCookie =
    req.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";

  const token = secret
    ? await getToken({
        req,
        secret,
        cookieName: secureCookie
          ? "__Secure-authjs.session-token"
          : "authjs.session-token",
      })
    : null;

  const isAuthenticated = Boolean(token && token.sub);
  const status = String(token?.status ?? "");
  const role = String(token?.role ?? "MEMBER");
  const mustChangePassword = Boolean(token?.mustChangePassword);

  const isChangePasswordRoute = pathname === "/change-password" || pathname.startsWith("/change-password/");
  const isElderDeskRoute = pathname === "/elder-desk" || pathname.startsWith("/elder-desk/");
  const isPublicRoute = PUBLIC_PATHS.has(pathname);
  const isPublicBudgetShareRoute = pathname.startsWith("/share/events");

  // 1. Force first-login password change for approved accounts with mustChangePassword = true
  if (isAuthenticated && status === "APPROVED" && mustChangePassword) {
    if (!isChangePasswordRoute) {
      return buildHardenedRedirect(req, "/change-password");
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // 2. Prevent users who do NOT need password change from lingering on /change-password
  if (isChangePasswordRoute) {
    if (!isAuthenticated) {
      return buildHardenedRedirect(req, "/sign-in");
    }
    if (!mustChangePassword) {
      const dest = role === "ADMIN" || role === "ELDER" ? "/elder-desk" : "/dashboard";
      return buildHardenedRedirect(req, dest);
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // 3. Allow public routes, while sending already-approved/active users off /sign-in cleanly
  if (isPublicRoute || isPublicBudgetShareRoute) {
    if (pathname === "/sign-in" && isAuthenticated && status === "APPROVED") {
      const nextParam = req.nextUrl.searchParams.get("next");
      const safeDest =
        isSafeRelativePath(nextParam) && nextParam !== "/sign-in" && !nextParam.startsWith("/api")
          ? nextParam
          : role === "ADMIN" || role === "ELDER"
            ? "/elder-desk"
            : "/dashboard";
      return buildHardenedRedirect(req, safeDest);
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // 4. All remaining app routes require an authenticated session
  if (!isAuthenticated) {
    const intended = `${pathname}${search}`;
    const query =
      isSafeRelativePath(intended) && intended !== "/" && !intended.startsWith("/api")
        ? { next: intended }
        : undefined;
    return buildHardenedRedirect(req, "/sign-in", query);
  }

  // 5. Enforce account approval status before granting portal access
  if (status !== "APPROVED") {
    return buildHardenedRedirect(req, "/sign-in", { error: "AccountNotApproved" });
  }

  // 6. Role gate for /elder-desk (ELDER or ADMIN only)
  if (isElderDeskRoute && role !== "ADMIN" && role !== "ELDER") {
    return buildHardenedRedirect(req, "/dashboard", { error: "Forbidden" });
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};