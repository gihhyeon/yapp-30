import Link from "next/link";
import styles from "./result.module.css";

export function ResultActions({
  onCopy,
  copyLabel = "연락처 복사하기",
}: {
  onCopy?: () => void;
  copyLabel?: string;
}) {
  return (
    <div className={styles.actions}>
      {onCopy && (
        <button className={styles.mainAction} type="button" onClick={onCopy}>
          <span aria-live="polite">{copyLabel}</span>
        </button>
      )}
      <Link
        href="/calendar"
        className={onCopy ? styles.subAction : styles.mainAction}
      >
        <span>캘린더로 돌아가기</span>
      </Link>
    </div>
  );
}
