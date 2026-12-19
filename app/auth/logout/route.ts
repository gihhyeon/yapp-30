import { NextResponse, type NextRequest } from "next/server";

import { createSessionClient } from "@/lib/supabase/session";

// POST /auth/logout — 세션 삭제 후 / 로 303.
// GET은 두지 않는다: 링크 prefetch로 의도치 않게 로그아웃되는 것을 막기 위해 (GET은 405).
export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const supabase = await createSessionClient();
  // local: 이 기기만 로그아웃. 쿠키를 먼저 지우므로 Supabase 호출이 실패해도 로그아웃됨
  // (기본값 global은 다른 기기까지 로그아웃하고, 네트워크 실패 시 로그인 상태가 남음)
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(`${origin}/`, { status: 303 });
}
