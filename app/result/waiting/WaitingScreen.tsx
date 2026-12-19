import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "../../decision/_components/Wordmark";
import screen from "../../decision/_components/screen.module.css";
import styles from "./waiting.module.css";

const deadlineFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function WaitingScreen({ deadline }: { deadline: string | null }) {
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
          상대방의
          <br />
          선택을 기다리고 있어요
        </p>
        {deadline && (
          <p>선택 마감 <time dateTime={deadline}>{deadlineFormat.format(new Date(deadline))}</time></p>
        )}
      </div>

      <footer className={screen.actions}>
        <Link
          href="/result"
          prefetch={false}
          className={`${screen.button} ${screen.filledButton} ${styles.pending}`}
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
          <span className={screen.actionLabel}>결과 확인하기</span>
        </Link>
      </footer>
    </main>
  );
}
