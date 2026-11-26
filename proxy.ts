import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/auth/domain";
import { getRequestOrigin } from "@/lib/request-origin";
import { getVerifiedAuthUser } from "@/lib/supabase/auth";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login", "/auth", "/privacy", "/terms-of-use"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const user = await getVerifiedAuthUser(supabase);

  const { pathname } = request.nextUrl;
  const origin = getRequestOrigin(request);

  const createRedirect = (path: string) => {
    const redirectResponse = NextResponse.redirect(new URL(path, origin));
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  if (user && !isAllowedEmail(user.email)) {
    await supabase.auth.signOut();
    return createRedirect("/login?error=domain_not_allowed");
  }

  if (!user && !isPublicPath(pathname)) {
    return createRedirect("/login");
  }

  if (user && pathname === "/login") {
    return createRedirect("/");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)",
  ],
};
