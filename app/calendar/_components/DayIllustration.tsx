import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./calendar.module.css";

const dayIllustrations: Partial<Record<number, {
  src: string;
  width: number;
  height: number;
  position: CSSProperties;
}>> = {};

export function DayIllustration({ day }: { day: number }) {
  const illustration = dayIllustrations[day];
  if (!illustration) return null;

  return (
    <Image
      src={illustration.src}
      width={illustration.width}
      height={illustration.height}
      alt=""
      className={styles.illustration}
      style={illustration.position}
    />
  );
}
