import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./question-detail.module.css";

type BottomActionProps = { children: ReactNode } & (
  | { href: string }
  | { formId: string; disabled: boolean; notice: string; failed: boolean }
);

export function BottomAction(props: BottomActionProps) {
  return (
    <div className={styles.bottomAction}>
      {"href" in props ? (
        <Link className={styles.action} href={props.href}>{props.children}</Link>
      ) : (
        <>
          {props.failed && (
            <p className={styles.actionError} role="alert">답변을 등록하지 못했어요. 다시 시도해 주세요.</p>
          )}
          <p className={styles.actionNotice}>{props.notice}</p>
          <button className={styles.action} type="submit" form={props.formId} disabled={props.disabled}>
            {props.children}
          </button>
        </>
      )}
    </div>
  );
}
