import Image from "next/image";
import { Wordmark } from "../../decision/_components/Wordmark";
import screen from "../../decision/_components/screen.module.css";
import styles from "./waiting.module.css";

export function WaitingScreen({ nickname = "졸린 루돌프" }: { nickname?: string }) {
  return (
    <main className={`${screen.screen} ${styles.screen}`} lang="ko">
      <div className={styles.snow} aria-hidden="true" />
      <header className={screen.header}>
        <Wordmark />
      </header>

      <div className={styles.body}>
        <div className={styles.avatar}>
          <Image
            className={styles.rudolph}
            src="/images/final-rudolph.png"
            alt=""
            width={1408}
            height={1117}
            unoptimized
            loading="eager"
          />
        </div>
        <p className={screen.headline}>
          {nickname}님의
          <br />
          선택을 기다리고 있어요
        </p>
      </div>

      <footer className={screen.actions}>
        <button
          type="button"
          className={`${screen.button} ${screen.filledButton} ${styles.pending}`}
          disabled
        >
          <span className={styles.spinnerFrame}>
            <Image
              className={styles.spinner}
              src="/images/final-spinner.svg"
              alt=""
              width={24}
              height={20}
            />
          </span>
          <span className={screen.actionLabel}>결과 대기 중</span>
        </button>
      </footer>
    </main>
  );
}
