import "server-only";

// 날짜·시연 모드 판단은 이 파일에서만 한다 (PLANNING.md 6장 "질문 공개", 9장 "시연 모드").
// 서버(Vercel)는 UTC로 동작하지만, open_at이 timestamptz라 시각끼리 비교하면 시간대와 무관하게 맞다.

/** 시연 배포(DEMO_MODE=true)면 날짜 제한과 마감을 적용하지 않는다. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/** 질문이 열렸는지. `openAt`은 daily_questions.open_at 값(ISO 문자열). */
export function isQuestionOpen(openAt: string, now: Date = new Date()): boolean {
  if (isDemoMode()) return true;
  return now.getTime() >= new Date(openAt).getTime();
}

/** 최종 선택 마감 (12/25 00:00 KST). 마감까지 선택하지 않으면 거절로 계산한다. */
export const DECISION_DEADLINE = "2026-12-25T00:00:00+09:00";

/** 최종 선택이 마감됐는지. 시연 모드에서는 마감을 적용하지 않는다. */
export function isDecisionClosed(now: Date = new Date()): boolean {
  if (isDemoMode()) return false;
  return now.getTime() >= new Date(DECISION_DEADLINE).getTime();
}

/** 화면에 보여 줄 마감 시각. 시연 모드면 null */
export function decisionDeadline(): string | null {
  return isDemoMode() ? null : DECISION_DEADLINE;
}
