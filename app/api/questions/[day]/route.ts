import { NextResponse, type NextRequest } from "next/server";

import { requireRegisteredUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { loadQuestionDetail } from "@/lib/questions";

// GET /api/questions/[day] — 질문, 내 답변, 상대 답변(내가 답했을 때만).
// 열리지 않은 날짜는 질문 문구도 내려주지 않는다.
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/questions/[day]">) {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  try {
    const result = await loadQuestionDetail(user.id, (await ctx.params).day);
    return result.ok ? NextResponse.json(result.detail) : errorResponse(result.code);
  } catch (e) {
    console.error("GET /api/questions/[day]", e);
    return errorResponse("INTERNAL_ERROR");
  }
}
