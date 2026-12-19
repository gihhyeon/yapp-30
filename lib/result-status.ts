// 최종 결과 계산 (docs/features/03-decision-result.md). DB에 저장하지 않고 요청마다 계산한다.
// 서버 전용 import가 없는 순수 함수: 조합을 스크립트로 확인하기 위해 분리.
import type { Choice, ResultStatus } from "@/types";

/**
 * - 둘 다 ACCEPT → SUCCESS (마감 전후 무관)
 * - 둘 다 선택했는데 ACCEPT가 아닌 쪽이 있음 → FAILED
 * - 마감 후 → FAILED (미선택은 거절로 계산)
 * - 마감 전: 내가 미선택 → NOT_DECIDED, 나만 선택 → PENDING (거절했어도 상대 선택 전까지는 대기)
 */
export function resultStatus(mine: Choice | null, partner: Choice | null, closed: boolean): ResultStatus {
  if (mine === "ACCEPT" && partner === "ACCEPT") return "SUCCESS";
  if ((mine && partner) || closed) return "FAILED";
  return mine ? "PENDING" : "NOT_DECIDED";
}
