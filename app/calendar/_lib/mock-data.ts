import { getKstDecemberDay } from "@/lib/kst-day";
import type { CalendarDay } from "@/types";
import { calendarLayout } from "./layout";

export function calendarToday(preview: string | string[] | undefined) {
  const previewDay = typeof preview === "string" && /^\d+$/.test(preview) ? Number(preview) : 0;
  const day = previewDay >= 1 && previewDay <= 24 ? previewDay : getKstDecemberDay() ?? 1;
  return Math.max(1, Math.min(day, 24));
}

const pastStatuses = ["REVEALED", "WAITING", "OPEN"] as const;

export function mockCalendar(today: number): CalendarDay[] {
  return calendarLayout.map(({ day }) => {
    if (day > today) return { day, status: "LOCKED" };
    if (day === today) return { day, status: "OPEN" };
    return { day, status: pastStatuses[(day - 1) % pastStatuses.length] };
  });
}
