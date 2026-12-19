import { NextResponse, type NextRequest } from "next/server";

import { requireRegisteredUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { getQuestion, getQuestionDetail, parseDay } from "@/lib/questions";

// GET /api/questions/[day] — 질문, 내 답변, 상대 답변(내가 답했을 때만).
// 열리지 않은 날짜는 질문 문구도 내려주지 않는다.
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/questions/[day]">) {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  const day = parseDay((await ctx.params).day);
  if (day === null) return errorResponse("INVALID_INPUT");

  try {
    const match = await getActiveMatch(user.id);
    if (!match) return errorResponse("NOT_MATCHED");

    const question = await getQuestion(day);
    if (!question?.open) return errorResponse("QUESTION_LOCKED");

    return NextResponse.json(await getQuestionDetail(user.id, match, day, question.content));
  } catch (e) {
    console.error("GET /api/questions/[day]", e);
    return errorResponse("INTERNAL_ERROR");
  }
}
