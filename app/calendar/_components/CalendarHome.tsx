"use client";

import Image from "next/image";
import { Syncopate } from "next/font/google";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CalendarDay } from "@/types";
import { visibleTiles } from "../_lib/layout";
import { openDoor, openedDoorsSnapshot, subscribeToOpenedDoors } from "../_lib/opened-doors";
import { CalendarTile } from "./CalendarTile";
import { QuestionCard } from "./QuestionCard";
import styles from "./calendar.module.css";

const syncopate = Syncopate({ subsets: ["latin"], weight: "700", variable: "--calendar-syncopate" });
const serverOpenedDoors = () => "";

export function CalendarHome({
  today,
  days,
  nickname,
}: {
  today: number;
  days: CalendarDay[];
  nickname: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [openingDay, setOpeningDay] = useState<number>();
  const [question, setQuestion] = useState<{ day: CalendarDay; origin: HTMLButtonElement }>();
  const [toast, setToast] = useState<{ day: number; tap: number }>();
  const toastTimer = useRef<number>(undefined);
  const shake = useRef<Animation>(undefined);
  const opened = useSyncExternalStore(subscribeToOpenedDoors, openedDoorsSnapshot, serverOpenedDoors);
  const openedDays = new Set(opened.split(","));

  useEffect(() => () => {
    window.clearTimeout(toastTimer.current);
    shake.current?.cancel();
  }, []);

  function pressTile(day: CalendarDay, button: HTMLButtonElement) {
    if (day.status === "LOCKED") {
      shake.current?.cancel();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        shake.current = button.animate(
          [{ translate: "0" }, { translate: "-4px" }, { translate: "4px" }, { translate: "0" }],
          { duration: 100, iterations: 3, easing: "ease-in-out" },
        );
      }
      setToast((previous) => ({ day: day.day, tap: (previous?.tap ?? 0) + 1 }));
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(undefined), 2000);
      return;
    }

    if (openedDays.has(String(day.day))) {
      setQuestion({ day, origin: button });
    } else {
      setOpeningDay(day.day);
      openDoor(day.day);
    }
  }

  return (
    <main className={`${styles.screen} ${syncopate.variable}`}>
      <div className={styles.content} data-expanded={expanded}>
        <header className={styles.header}>
          <h1 lang="en">MERRY<br />CHRISTMAS</h1>
          <p className={styles.nickname}>
            <span className={styles.avatar}>
              <Image src="/images/calendar-avatar-rudolph.png" width={26} height={21} alt="" loading="eager" />
            </span>
            {nickname}님과 캘린더 여는중
          </p>
        </header>

        <div className={styles.grid} id="calendar-grid">
          {visibleTiles(today, expanded).map((tile) => {
            const day = days[tile.day - 1];
            return (
              <CalendarTile
                key={tile.day}
                tile={tile}
                status={day.status}
                isToday={tile.day === today}
                opened={day.status !== "LOCKED" && openedDays.has(String(day.day))}
                animateDoor={tile.day === openingDay}
                onPress={(button) => pressTile(day, button)}
              />
            );
          })}
        </div>
        <button
          type="button"
          className={styles.toggle}
          aria-controls="calendar-grid"
          aria-expanded={expanded}
          onClick={() => {
            setOpeningDay(undefined);
            setExpanded(!expanded);
          }}
        >
          {expanded ? "캘린더 닫기" : "캘린더 전부 펼치기"}
        </button>
        {!expanded && (
          <Image
            className={styles.decoration}
            src="/images/calendar-bottom-calendar.png"
            width={231}
            height={231}
            alt=""
            loading="eager"
            unoptimized
          />
        )}
      </div>

      <div className={styles.toastRegion} role="status">
        {toast && <span className={styles.toast} key={toast.tap}>12월 {toast.day}일에 열려요</span>}
      </div>

      {question && (
        <QuestionCard
          day={question.day}
          origin={question.origin}
          onDismiss={() => setQuestion(undefined)}
        />
      )}
    </main>
  );
}
