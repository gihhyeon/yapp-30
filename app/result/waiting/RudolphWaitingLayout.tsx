import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "../../decision/_components/Wordmark";
import screen from "../../decision/_components/screen.module.css";
import styles from "./waiting.module.css";

type Props = {
  headline: ReactNode;
  actionLabel: string;
  actionHref?: string;
  footerActions?: ReactNode;
  children?: ReactNode;
};

export function RudolphWaitingLayout({
  headline,
  actionLabel,
  actionHref,
  footerActions,
  children,
}: Props) {
  const actionClassName = `${screen.button} ${screen.filledButton} ${styles.pending}`;
  const actionContent = (
    <>
      <span className={styles.spinnerFrame}>
        <Image
          className={styles.spinner}
          src="/images/final-spinner.svg"
          alt=""
          width={24}
          height={20}
        />
      </span>
      <span className={screen.actionLabel}>{actionLabel}</span>
    </>
  );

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
        <p className={screen.headline}>{headline}</p>
        {children}
      </div>

      <footer className={screen.actions}>
        {actionHref ? (
          <Link href={actionHref} prefetch={false} className={actionClassName}>
            {actionContent}
          </Link>
        ) : (
          <button type="button" className={actionClassName} disabled>
            {actionContent}
          </button>
        )}
        {footerActions}
      </footer>
    </main>
  );
}
