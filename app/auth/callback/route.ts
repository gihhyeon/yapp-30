import { NextResponse, type NextRequest } from "next/server";

import { createSessionClient } from "@/lib/supabase/session";

// GET /auth/callback — 구글 로그인 완료. code를 세션 쿠키로 바꾼 뒤 / 로 302.
// code가 없거나(사용자가 취소하면 ?error=access_denied) 교환에 실패하면 /?error=login_failed.
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/`);
    }
  }
  return NextResponse.redirect(`${origin}/?error=login_failed`);
}
