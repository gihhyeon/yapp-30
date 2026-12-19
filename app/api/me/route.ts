import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { createServiceClient } from "@/lib/supabase/server";

// GET /api/me — 등록 여부, 닉네임, 상대 배정 여부(matched). 미로그인이면 401 UNAUTHORIZED.
// 이름·연락처·구글 이메일은 응답에 넣지 않는다.
export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createServiceClient()
    .from("users")
    .select("nickname")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return errorResponse("INTERNAL_ERROR");
  if (!data) return NextResponse.json({ registered: false, suggestedName: user.suggestedName });

  let matched: boolean;
  try {
    matched = (await getActiveMatch(user.id)) !== null;
  } catch {
    return errorResponse("INTERNAL_ERROR");
  }
  return NextResponse.json({ registered: true, nickname: data.nickname, matched });
}
