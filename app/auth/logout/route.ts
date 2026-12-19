import { NextResponse, type NextRequest } from "next/server";

import { createSessionClient } from "@/lib/supabase/session";

// POST /auth/logout — 세션 삭제 후 / 로 303.
// GET은 두지 않는다: 링크 prefetch로 의도치 않게 로그아웃되는 것을 막기 위해 (GET은 405).
export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(`${origin}/`, { status: 303 });
}
