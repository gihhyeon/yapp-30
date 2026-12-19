"use client";

import Image from "next/image";
import { Wordmark } from "./Wordmark";
import screen from "./screen.module.css";
import styles from "./decision.module.css";

type DecisionScreenProps = {
  nickname?: string;
  questionCount?: number;
  onReview?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
};

export function DecisionScreen({
  nickname = "졸린 루돌프",
  questionCount = 19,
  onReview,
  onAccept,
  onDecline,
}: DecisionScreenProps) {
  return (
    <main className={screen.screen} lang="ko">
      <header className={screen.header}>
        <Wordmark />
        <p className={screen.headline}>
          {nickname}님과 {questionCount}번 질문을 주고받았어요
        </p>
      </header>

      <div className={styles.body}>
        <Image
          className={styles.calendar}
          src="/images/final-calendar.png"
          alt=""
          width={1254}
          height={1254}
          unoptimized
          loading="eager"
        />
        <button type="button" className={`${screen.button} ${styles.review}`} onClick={onReview}>
          질문과 답변 다시 보기
          <Image src="/images/final-chevron.svg" alt="" width={20} height={20} />
        </button>
      </div>

      <footer className={screen.actions}>
        <button
          type="button"
          className={`${screen.button} ${screen.filledButton} ${styles.accept}`}
          onClick={onAccept}
        >
          <span className={screen.actionLabel}>{nickname}님이 궁금해요</span>
        </button>
        <button type="button" className={`${screen.button} ${styles.decline}`} onClick={onDecline}>
          여기까지 할래요
        </button>
      </footer>
    </main>
  );
}
