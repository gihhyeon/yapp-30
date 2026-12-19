// 화면용: KST 기준 오늘이 12월 며칠인지(12월이 아니면 null). 헤더 "오늘의 질문" 판단에만 쓴다.
// 서버 전용 lib/date.ts와 분리한 이유: 그 파일은 server-only라 클라이언트에서 import할 수 없다.
const kstDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
});

export function getKstDecemberDay(now = new Date()): number | null {
  const parts = kstDate.formatToParts(now);
  const month = parts.find(({ type }) => type === "month")?.value;
  const day = parts.find(({ type }) => type === "day")?.value;

  return month === "12" ? Number(day) : null;
}
