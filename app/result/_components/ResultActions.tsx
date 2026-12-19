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
        href={onCopy ? "/calendar" : "/"}
        className={onCopy ? styles.subAction : styles.mainAction}
      >
        <span>{onCopy ? "캘린더로 돌아가기" : "처음으로"}</span>
      </Link>
    </div>
  );
}
