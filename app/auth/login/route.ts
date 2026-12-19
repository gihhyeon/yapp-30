import { NextResponse, type NextRequest } from "next/server";

import { createSessionClient } from "@/lib/supabase/session";

// GET /auth/login — 구글 로그인 시작. 구글 로그인 화면으로 302.
export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  const supabase = await createSessionClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    return NextResponse.redirect(`${origin}/?error=login_failed`);
  }
  return NextResponse.redirect(data.url);
}
