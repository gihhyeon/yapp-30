import { NextResponse, type NextRequest } from "next/server";

import { requireRegisteredUser } from "@/lib/auth";
import { isDecisionClosed } from "@/lib/date";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { getQuestion, hasAnswered } from "@/lib/questions";
import { getMyChoice, getResult } from "@/lib/result";
import { createServiceClient } from "@/lib/supabase/server";

const LAST_DAY = 24;

// POST /api/decisions — 최종 선택 { choice: "ACCEPT" | "DECLINE" } → 201 결과(GET /api/result와 같은 형태).
// 24일 질문에 내가 답한 뒤 마감(12/25 00:00 KST) 전까지 한 번만. 변경 불가.
export async function POST(request: NextRequest) {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  let choice: unknown;
  try {
    choice = ((await request.json()) as { choice?: unknown } | null)?.choice;
  } catch {
    choice = undefined;
  }

  try {
    const match = await getActiveMatch(user.id);
    if (!match) return errorResponse("NOT_MATCHED");
    if (choice !== "ACCEPT" && choice !== "DECLINE") {
      return errorResponse("INVALID_INPUT", "choice는 ACCEPT 또는 DECLINE이어야 해요.");
    }
    if (isDecisionClosed()) return errorResponse("DECISION_CLOSED");

    const lastQuestion = await getQuestion(LAST_DAY);
    if (!lastQuestion?.open || !(await hasAnswered(user.id, match, LAST_DAY))) {
      return errorResponse("DECISION_NOT_OPEN");
    }
    if (await getMyChoice(user.id, match)) return errorResponse("ALREADY_DECIDED");

    const { error } = await createServiceClient()
      .from("decisions")
      .insert({ match_id: match.matchId, user_id: user.id, choice });
    if (error) {
      // 동시에 두 번 눌러 먼저 들어간 선택이 있으면 unique 제약 위반
      if (error.code === "23505") return errorResponse("ALREADY_DECIDED");
      throw error;
    }

    return NextResponse.json(await getResult(user.id, match), { status: 201 });
  } catch {
    return errorResponse("INTERNAL_ERROR");
  }
}
