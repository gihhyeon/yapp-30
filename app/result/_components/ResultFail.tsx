import Image from "next/image";
import { ResultActions } from "./ResultActions";
import { ResultTitle } from "./ResultTitle";
import styles from "./result.module.css";

export function ResultFail() {
  return (
    <main className={`${styles.screen} ${styles.fail}`} lang="ko">
      <div className={styles.content}>
        <ResultTitle
          title="Not This Time..."
          message="아쉽게도 매칭에 실패했어요."
        />
        <div className={styles.failMessage}>
          <Image
            src="/images/result-rudolph-sad.png"
            alt=""
            width={323}
            height={256}
            unoptimized
          />
          <p>
            상대방의 정보는 공개되지 않아요.
            <br />
            올해는 산타랑 보내는 걸로!
          </p>
        </div>
      </div>
      <ResultActions />
    </main>
  );
}
