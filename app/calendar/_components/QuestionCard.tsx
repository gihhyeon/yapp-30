import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import type { CalendarDay } from "@/types";
import { DayIllustration } from "./DayIllustration";
import styles from "./calendar.module.css";

const question = "올해 가장 기억에 남는\n순간은 언제였나요?";
const easing = "cubic-bezier(0.2, 0, 0, 1)";

function transformBetween(from: DOMRect, to: DOMRect) {
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 2 - from.top - from.height / 2;
  return `translate(${dx}px, ${dy}px) scale(${to.width / from.width}, ${to.height / from.height})`;
}

export function QuestionCard({
  day,
  origin,
  onDismiss,
}: {
  day: CalendarDay;
  origin: HTMLButtonElement;
  onDismiss: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const leaving = useRef(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const card = cardRef.current!;
    const dim = dimRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    dialog.showModal();
    card.focus({ preventScroll: true });
    animations.current = [
      card.animate(
        reduce
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ transform: transformBetween(card.getBoundingClientRect(), origin.getBoundingClientRect()) }, { transform: "none" }],
        { duration: reduce ? 150 : 400, easing: reduce ? "linear" : easing },
      ),
      dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 150 : 300, easing: reduce ? "linear" : "ease-out" }),
    ];

    return () => {
      animations.current.forEach((animation) => animation.cancel());
      dialog.close();
      origin.focus({ preventScroll: true });
    };
  }, [origin]);

  function leave(action: "close" | "answer") {
    if (leaving.current) return;
    leaving.current = true;
    const card = cardRef.current!;
    const dim = dimRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { opacity, transform } = getComputedStyle(card);
    const dimOpacity = getComputedStyle(dim).opacity;
    animations.current.forEach((animation) => animation.cancel());

    const duration = reduce ? 150 : action === "close" ? 250 : 350;
    const target = action === "close" ? origin.getBoundingClientRect() : dialogRef.current!.getBoundingClientRect();
    const endTransform = transformBetween(card.getBoundingClientRect(), target);
    const animation = card.animate(
      reduce
        ? [{ opacity }, { opacity: 0 }]
        : [{ transform }, { transform: endTransform, borderRadius: action === "answer" ? "0" : "2px" }],
      { duration, easing: reduce ? "linear" : action === "close" ? "ease-in" : easing, fill: "forwards" },
    );
    animations.current = [
      animation,
      dim.animate([{ opacity: dimOpacity }, { opacity: action === "close" ? 0 : 1 }], { duration, fill: "forwards" }),
    ];

    void animation.finished.then(() => {
      if (action === "answer") router.push(`/calendar/${day.day}`);
      else onDismiss();
    }, () => {});
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-modal="true"
      aria-labelledby="calendar-question"
      onCancel={(event) => {
        event.preventDefault();
        leave("close");
      }}
    >
      <div ref={dimRef} className={styles.dim} onClick={() => leave("close")} aria-hidden="true" />
      <section ref={cardRef} className={styles.card} tabIndex={-1}>
        <div className={styles.cardHeader}>
          <span lang="en">DAY {day.day} · 12.{day.day}</span>
          <button type="button" aria-label="닫기" onClick={() => leave("close")}>
            <Image src="/images/calendar-close.svg" width={24} height={24} alt="" />
          </button>
        </div>
        <div className={styles.questionIllustration} aria-hidden="true">
          <DayIllustration day={day.day} />
        </div>
        <h2 id="calendar-question">{question}</h2>
        <button type="button" className={styles.answer} onClick={() => leave("answer")}>
          {day.status === "OPEN" ? "답변하러 가기" : "답변 보러 가기"}
        </button>
      </section>
    </dialog>
  );
}
