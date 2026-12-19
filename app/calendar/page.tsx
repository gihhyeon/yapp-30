import { redirect } from "next/navigation";
import { NextResponse, connection } from "next/server";
import { Suspense } from "react";
import { requireRegisteredUser } from "@/lib/auth";
import { getActiveMatch } from "@/lib/match";
import { getCalendar } from "@/lib/questions";
import { CalendarHome } from "./_components/CalendarHome";
import styles from "./_components/calendar.module.css";
import { calendarLayout } from "./_lib/layout";
import { calendarToday, mockCalendar } from "./_lib/mock-data";

async function CalendarForToday({ searchParams }: PageProps<"/calendar">) {
  await connection();
  if (process.env.NODE_ENV === "development") {
    const { mock, today: previewDay } = await searchParams;
    if (mock !== undefined || previewDay !== undefined) {
      const today = calendarToday(previewDay);
      return <CalendarHome today={today} days={mockCalendar(today)} nickname="졸린 루돌프" />;
    }
  }

  const user = await requireRegisteredUser();
  if (user instanceof NextResponse) {
    if (user.status === 401 || user.status === 403) redirect("/");
    throw new Error("캘린더에서 사용자 등록 여부를 확인하지 못했어요.");
  }

  const match = await getActiveMatch(user.id);
  if (!match) redirect("/");

  const calendar = await getCalendar(user.id, match);
  const statusByDay = new Map(calendar.map(({ day, status }) => [day, status]));
  const days = calendarLayout.map(({ day }) => ({
    day,
    status: statusByDay.get(day) ?? "LOCKED",
  }));

  return <CalendarHome today={calendarToday(undefined)} days={days} nickname={user.nickname} />;
}

export default function CalendarPage(props: PageProps<"/calendar">) {
  return (
    <Suspense fallback={<div className={styles.screen} />}>
      <CalendarForToday {...props} />
    </Suspense>
  );
}
