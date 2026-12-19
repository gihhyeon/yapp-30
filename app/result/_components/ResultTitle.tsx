import styles from "./result.module.css";

export function ResultTitle({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <header className={styles.title}>
      <h1 lang="en">
        {title}
      </h1>
      <p>{message}</p>
    </header>
  );
}
