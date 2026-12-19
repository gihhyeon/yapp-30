export const DECISION_DEADLINE = new Date("2026-12-25T00:00:00+09:00");

const isDemoMode = process.env.DEMO_MODE === "true";

export function getKstToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function isQuestionOpen(openAt: string | Date, now: Date = new Date()): boolean {
  if (isDemoMode) {
    return true;
  }

  const openAtDate = openAt instanceof Date ? openAt : new Date(openAt);
  if (Number.isNaN(openAtDate.getTime())) {
    throw new TypeError("Invalid question open_at value.");
  }

  return now.getTime() >= openAtDate.getTime();
}

export function isDecisionClosed(now: Date = new Date()): boolean {
  return !isDemoMode && now.getTime() >= DECISION_DEADLINE.getTime();
}
