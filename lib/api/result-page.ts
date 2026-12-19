import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { requireRegisteredUser } from "@/lib/auth";
import { getActiveMatch, type ActiveMatch } from "@/lib/match";
import { getResult } from "@/lib/result";
import { createServiceClient } from "@/lib/supabase/server";
import { resultPath } from "./result-path";
import type { ResultStatus } from "@/types";

export async function loadResultPage(expectedStatus?: ResultStatus) {
  await io();
  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) {
    if (user.status === 401 || user.status === 403) redirect("/");
    throw new Error("사용자 등록 여부를 확인하지 못했어요.");
  }

  const match = await getActiveMatch(user.id);
  if (!match) redirect("/calendar");

  const result = await getResult(user.id, match);
  if (result.status !== expectedStatus) redirect(resultPath[result.status]);

  return { userId: user.id, match, result };
}

export async function getPartnerNickname(match: ActiveMatch): Promise<string> {
  const { data, error } = await createServiceClient()
    .from("users")
    .select("nickname")
    .eq("id", match.partnerId)
    .single();
  if (error) throw error;
  return data.nickname;
}
