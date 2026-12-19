import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarHome } from "./_components/CalendarHome";
import styles from "./_components/calendar.module.css";
import { calendarToday, mockCalendar } from "./_lib/mock-data";

async function CalendarForToday({ searchParams }: PageProps<"/calendar">) {
  await connection();
  const preview = process.env.NODE_ENV === "development" ? (await searchParams).today : undefined;
  const today = calendarToday(preview);

  return <CalendarHome today={today} days={mockCalendar(today)} nickname="졸린 루돌프" />;
}

export default function CalendarPage(props: PageProps<"/calendar">) {
  return (
    <Suspense fallback={<div className={styles.screen} />}>
      <CalendarForToday {...props} />
    </Suspense>
  );
}
