import type { CSSProperties } from "react";
import styles from "./calendar.module.css";

type Illustration = {
  src: string;
  // 칸 안에서 그림 상자의 위치·크기 (Figma 노드 값)
  box: CSSProperties;
  // 원본이 상자보다 크게 잘려 들어가는 그림만: 상자 기준 이미지 위치·크기(%)
  crop?: CSSProperties;
};

const centered = (dx = 0, dy = 0): CSSProperties => ({
  left: `calc(50% + ${dx}px)`,
  top: `calc(50% + ${dy}px)`,
  translate: "-50% -50%",
});

const stockingCrop: CSSProperties = { width: "164.2%", height: "106.27%", left: "-30.21%", top: "-3.4%" };

// Figma "02 · 캘린더 홈" 펼친 캘린더 기준. 아직 그림이 없는 날은 비워 둔다.
const dayIllustrations: Partial<Record<number, Illustration>> = {
  1: { src: "/images/calendar-day-gingerbread.png", box: { width: 109.5, height: 100.06, ...centered(38.26) } },
  2: { src: "/images/calendar-day-tree-small.png", box: { width: 98.03, height: 89.59, ...centered(0, 7.79) } },
  5: {
    src: "/images/calendar-day-candy-cane.png",
    box: { left: 12.19, top: 52.4, width: 58.62, height: 94.77 },
    crop: { width: "162.34%", height: "133.87%", left: "-35.06%", top: "-21.42%" },
  },
  6: { src: "/images/calendar-day-stocking-pink.png", box: { width: 120, height: 90, ...centered() } },
  10: { src: "/images/calendar-bottom-calendar.png", box: { left: 47.03, top: 6.03, width: 77.94, height: 77.94 } },
  11: { src: "/images/calendar-day-mittens.png", box: { width: 86.11, height: 78.69, ...centered(0, 5.65) } },
  19: { src: "/images/calendar-day-wreath.png", box: { width: 107.51, height: 98.25, ...centered(37.23) } },
  20: {
    src: "/images/calendar-day-ornament.png",
    box: { left: 22.25, top: 30, width: 38.51, height: 52 },
    crop: { width: "158.23%", height: "115.87%", left: "-28.48%", top: "-9.5%" },
  },
  21: { src: "/images/calendar-day-stocking.png", box: { left: 22.38, top: 29, width: 38.24, height: 54 }, crop: stockingCrop },
  22: {
    src: "/images/calendar-avatar-rudolph.png",
    box: { left: "50%", bottom: 22.08, width: 107.51, height: 85.29, translate: "-50% 0" },
  },
  23: { src: "/images/calendar-day-stocking.png", box: { left: 10, top: 62.52, width: 63, height: 88.96 }, crop: stockingCrop },
  24: {
    src: "/images/calendar-day-tree.png",
    box: { left: 51.14, top: 66.5, width: 69.72, height: 111 },
    crop: { width: "198.41%", height: "113.9%", left: "-48.81%", top: "-8.43%" },
  },
};

// next/image 최적화(WebP 변환)를 거치면 투명 PNG가 깨지므로 원본을 <img>로 그대로 쓴다.
export function DayIllustration({ day }: { day: number }) {
  const illustration = dayIllustrations[day];
  if (!illustration) return null;

  return (
    <span className={styles.illustration} style={illustration.box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={illustration.src}
        alt=""
        draggable={false}
        style={illustration.crop ?? { inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
      />
    </span>
  );
}
