import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { createServiceClient } from "@/lib/supabase/server";

// GET /api/me — 등록 여부와 닉네임. 미로그인이면 401 UNAUTHORIZED.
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
  return NextResponse.json({ registered: true, nickname: data.nickname });
}
