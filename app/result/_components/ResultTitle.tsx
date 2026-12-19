import { Syncopate } from "next/font/google";
import styles from "./result.module.css";

const syncopate = Syncopate({ subsets: ["latin"], weight: "700" });

export function ResultTitle({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <header className={styles.title}>
      <h1 className={syncopate.className} lang="en">
        {title}
      </h1>
      <p>{message}</p>
    </header>
  );
}
