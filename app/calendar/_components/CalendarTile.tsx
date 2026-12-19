import Image from "next/image";
import type { CalendarDay } from "@/types";
import type { visibleTiles } from "../_lib/layout";
import { DayIllustration } from "./DayIllustration";
import styles from "./calendar.module.css";

type Tile = ReturnType<typeof visibleTiles>[number];

export function CalendarTile({
  tile,
  status,
  isToday,
  opened,
  animateDoor,
  onPress,
}: {
  tile: Tile;
  status: CalendarDay["status"];
  isToday: boolean;
  opened: boolean;
  animateDoor: boolean;
  onPress: (button: HTMLButtonElement) => void;
}) {
  const { day, row, column, width, height, color } = tile;
  const locked = status === "LOCKED";
  const lock = color === "green" || color === "red" ? "light" : "dark";
  const stateLabel = locked ? "잠김" : opened ? "문 열림, 질문 확인하기" : "열림";

  return (
    <button
      type="button"
      className={styles.tile}
      style={{ gridRow: `${row} / span ${height}`, gridColumn: `${column} / span ${width}` }}
      data-color={color}
      data-width={width}
      data-opened={opened}
      data-animate-door={animateDoor}
      aria-current={isToday ? "date" : undefined}
      aria-label={`12월 ${day}일, ${isToday ? "오늘, " : ""}${stateLabel}`}
      aria-haspopup={opened ? "dialog" : undefined}
      onClick={(event) => onPress(event.currentTarget)}
    >
      <span className={styles.inside} aria-hidden="true">
        <span className={styles.clickChip} lang="en">Click!</span>
        <span className={styles.doorCopy}>질문 확인하기</span>
      </span>
      <span className={styles.restingDoor} aria-hidden="true">
        <span className={styles.doorPanel} />
        <span className={styles.doorKnob} />
      </span>
      <span className={styles.front} aria-hidden="true">
        <span className={day === 24 ? styles.eve : styles.date}>
          {day}
          {day === 24 && <span lang="en">Christmas Eve</span>}
        </span>
        <DayIllustration day={day} />
        {isToday && <span className={styles.today} lang="en">TODAY</span>}
        {locked && (
          <Image
            className={styles.lock}
            src={`/images/calendar-lock-${lock}.svg`}
            width={18}
            height={18}
            alt=""
          />
        )}
      </span>
      {isToday && !opened && <span className={styles.here} lang="en" aria-hidden="true">HERE!</span>}
    </button>
  );
}
