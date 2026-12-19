import "server-only";

import { createServiceClient } from "@/lib/supabase/server";

export type ActiveMatch = { matchId: string; partnerId: string };

/**
 * 내 매칭과 상대 id. 상대가 아직 없으면(user_b_id is null) null.
 * 매칭 상태는 저장하지 않고 user_b_id로 판단한다 (PLANNING.md 6장).
 */
export async function getActiveMatch(userId: string): Promise<ActiveMatch | null> {
  const { data, error } = await createServiceClient()
    .from("matches")
    .select("id, user_a_id, user_b_id")
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .maybeSingle();

  if (error) throw error;
  if (!data?.user_b_id) return null;
  return {
    matchId: data.id,
    partnerId: data.user_a_id === userId ? data.user_b_id : data.user_a_id,
  };
}
