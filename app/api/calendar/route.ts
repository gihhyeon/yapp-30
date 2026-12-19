import { NextResponse } from "next/server";

import { requireRegisteredUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { getCalendar } from "@/lib/questions";

// GET /api/calendar — 1~24일 칸 상태. 질문 문구는 넣지 않는다.
export async function GET() {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  try {
    const match = await getActiveMatch(user.id);
    if (!match) return errorResponse("NOT_MATCHED");
    return NextResponse.json(await getCalendar(user.id, match));
  } catch (e) {
    console.error("GET /api/calendar", e);
    return errorResponse("INTERNAL_ERROR");
  }
}
