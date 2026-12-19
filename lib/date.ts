import "server-only";

// 날짜·시연 모드 판단은 이 파일에서만 한다 (PLANNING.md 6장 "질문 공개", 9장 "시연 모드").
// 서버(Vercel)는 UTC로 동작하지만, open_at이 timestamptz라 시각끼리 비교하면 시간대와 무관하게 맞다.

/** 시연 배포(DEMO_MODE=true)면 날짜 제한과 마감을 적용하지 않는다. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/**
 * 날짜 제한을 건너뛸지. 시연 배포이면서 시연 계정(users.is_demo)일 때만.
 * 시연 배포와 실제 서비스가 같은 Supabase를 쓰므로, 실제 계정이 시연 배포로 로그인해
 * 자기 실제 매칭의 미래 질문을 미리 보거나 답하는 것을 막는다.
 */
export function skipsDateLimit(isDemoUser: boolean): boolean {
  return isDemoMode() && isDemoUser;
}

/** 질문이 열렸는지. `openAt`은 daily_questions.open_at 값(ISO 문자열). */
export function isQuestionOpen(openAt: string, isDemoUser: boolean, now: Date = new Date()): boolean {
  if (skipsDateLimit(isDemoUser)) return true;
  return now.getTime() >= new Date(openAt).getTime();
}
