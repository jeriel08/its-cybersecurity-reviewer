import { NextResponse } from "next/server";
import { ALLOWED_EMAIL_DOMAIN, isAllowedEmail } from "@/lib/auth/domain";
import { getRequestOrigin } from "@/lib/request-origin";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = getRequestOrigin(request);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description") ?? "";
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (oauthError) {
    const mapped = oauthErrorDescription
      .toLowerCase()
      .includes(ALLOWED_EMAIL_DOMAIN)
      ? "domain_not_allowed"
      : "auth_callback_failed";
    return NextResponse.redirect(`${origin}/login?error=${mapped}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !isAllowedEmail(user.email)) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=domain_not_allowed`);
      }

      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
