import { NextResponse } from "next/server";

import { requireRegisteredUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { getActiveMatch } from "@/lib/match";
import { getResult } from "@/lib/result";

// GET /api/result — 최종 결과 { status, deadline, partner? }. partner는 SUCCESS일 때만.
export async function GET() {
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) return user;

  try {
    const match = await getActiveMatch(user.id);
    if (!match) return errorResponse("NOT_MATCHED");
    return NextResponse.json(await getResult(user.id, match));
  } catch {
    return errorResponse("INTERNAL_ERROR");
  }
}
