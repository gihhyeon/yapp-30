import "server-only";

import { decisionDeadline, isDecisionClosed } from "@/lib/date";
import type { ActiveMatch } from "@/lib/match";
import { resultStatus } from "@/lib/result-status";
import { createServiceClient } from "@/lib/supabase/server";
import type { Choice, ResultView } from "@/types";

/** 이 매칭에서 내 선택 (없으면 null) */
export async function getMyChoice(userId: string, match: ActiveMatch): Promise<Choice | null> {
  const { data, error } = await createServiceClient()
    .from("decisions")
    .select("choice")
    .eq("match_id", match.matchId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data?.choice as Choice | undefined) ?? null;
}

/**
 * 결과 계산. 상대 이름·연락처는 SUCCESS일 때만 조회한다
 * (상대 개인정보를 읽는 코드는 이 분기 한 곳에만 둠).
 */
export async function getResult(userId: string, match: ActiveMatch): Promise<ResultView> {
  const db = createServiceClient();
  const { data, error } = await db
    .from("decisions")
    .select("user_id, choice")
    .eq("match_id", match.matchId);
  if (error) throw error;

  const choiceOf = (id: string) => (data.find((d) => d.user_id === id)?.choice as Choice | undefined) ?? null;
  const status = resultStatus(choiceOf(userId), choiceOf(match.partnerId), isDecisionClosed());
  const deadline = decisionDeadline();

  if (status !== "SUCCESS") return { status, deadline };

  const partner = await db
    .from("users")
    .select("name, phone, instagram")
    .eq("id", match.partnerId)
    .single();
  if (partner.error) throw partner.error;
  return { status, deadline, partner: partner.data };
}
